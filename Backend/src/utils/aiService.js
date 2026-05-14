/**
 * VisualETD - AI Service
 * Real OCR-based meter reading + tampering detection
 *
 * Install dependencies first:
 *   npm install tesseract.js sharp
 */

import Tesseract from 'tesseract.js';
import sharp from 'sharp';
import fs from 'fs';

// ─── OCR: Read the meter digits ──────────────────────────────────────────────

/**
 * STRATEGY: Run OCR twice — once on the full image (PSM 11, sparse),
 * once on the cropped top-centre strip where the digit display lives.
 * Then pick the best candidate using validation rules.
 *
 * This prevents serial numbers, scale labels, and other text on the
 * meter body from polluting the reading (which caused "100,001,000 kWh").
 */

/**
 * Crop to the upper-centre zone of the meter where the digit roller/LCD sits.
 * Typical Indian static/electromechanical meters have the display in the
 * top 15–45% of the image, horizontally centred.
 */
async function cropDisplayZone(imagePath) {
  const meta = await sharp(imagePath).metadata();
  const { width, height } = meta;

  // Tight crop — digit roller row only (top 18%–38% of image height).
  // Reduced cHeight from 0.33 → 0.20 so the serial number / brand
  // text rows below the display window are fully excluded.
  const left   = Math.floor(width * 0.15);
  const top    = Math.floor(height * 0.18);
  const cWidth = Math.floor(width * 0.70);
  const cHeight= Math.floor(height * 0.20);

  return sharp(imagePath)
    .extract({ left, top, width: cWidth, height: cHeight })
    .resize({ width: 900, withoutEnlargement: false })
    .greyscale()
    .normalise()
    .sharpen({ sigma: 2 })
    .threshold(128)           // binarise — makes roller digits crisp
    .png()
    .toBuffer();
}

/**
 * Full-image pre-process (fallback / secondary pass).
 */
async function preprocessFull(imagePath) {
  return sharp(imagePath)
    .resize({ width: 1200, withoutEnlargement: false })
    .greyscale()
    .normalise()
    .sharpen({ sigma: 1.5 })
    .png()
    .toBuffer();
}

/**
 * Run Tesseract on a buffer and return { text, confidence }.
 */
async function tesseractRun(buffer, psmMode) {
  const { data } = await Tesseract.recognize(buffer, 'eng', {
    tessedit_char_whitelist: '0123456789.',
    tessedit_pageseg_mode: String(psmMode),
    tessedit_ocr_engine_mode: '1',
  });
  return { text: data.text.trim(), confidence: data.confidence };
}

/**
 * From a raw OCR string, extract all candidate numbers and score them.
 *
 * Rules for a valid meter reading:
 *  - Between 1 and 7 digits before the decimal  (0–9999999 kWh)
 *  - At most 1 decimal digit (the 1/10 kWh drum is common in India)
 *  - NOT a 4-digit year (1900–2099)
 *  - NOT a known noise value (240, 50, 5, 30, 3200…)
 *
 * Returns the best candidate as a float, or 0 if nothing valid found.
 */
function extractReading(rawText) {
  const NOISE = new Set([240, 50, 5, 30, 3200, 230, 415, 110, 220, 1, 10, 100, 1000, 10000]);
  const candidates = [];

  // Match numbers like 00003.4 or 12345 or 0003
  const matches = rawText.match(/\b\d{1,7}\.?\d?\b/g) || [];

  for (const m of matches) {
    const val = parseFloat(m);
    const digits = m.replace('.', '').length;

    if (isNaN(val)) continue;
    if (val >= 1900 && val <= 2099) continue;     // year — skip
    if (NOISE.has(val)) continue;                 // known electrical label — skip
    if (digits < 1 || digits > 7) continue;

    // Reject 6-digit numbers that look like serial numbers (100000–999999)
    // Real meter readings that high are extremely rare; serial nos. are common
    if (digits === 6 && val >= 100000) continue;

    // Prefer numbers with leading zeros — meter rollers always show fixed-width
    // e.g. "00003" is almost certainly a reading; "470946" is a serial number
    const hasLeadingZero = m.startsWith('0');
    const score = digits * 10
      + (val > 0 ? 5 : 0)
      + (hasLeadingZero ? 20 : 0);   // strong bonus for leading-zero numbers

    candidates.push({ val, score, raw: m });
  }

  if (candidates.length === 0) return 0;

  candidates.sort((a, b) => b.score - a.score || b.raw.length - a.raw.length);
  console.log('🔢 OCR candidates:', candidates.map(c => `${c.raw}(score:${c.score})`).join(', '));
  return candidates[0].val;
}

/**
 * Main OCR entry: tries cropped zone first, falls back to full image.
 */
async function runOCR(imagePath) {
  let reading = 0;
  let confidence = 0;
  let rawText = '';

  // ── Pass 1: cropped display zone (most reliable) ──────────────────────────
  try {
    const cropBuf = await cropDisplayZone(imagePath);
    const result  = await tesseractRun(cropBuf, 7);   // PSM 7 = single line
    rawText    = result.text;
    confidence = result.confidence;
    reading    = extractReading(rawText);

    console.log(`📄 [Crop pass] "${rawText}" | conf: ${confidence.toFixed(1)}% | reading: ${reading}`);
  } catch (e) {
    console.warn('⚠️  Crop pass failed:', e.message);
  }

  // ── Pass 2: full image sparse (if crop gave nothing useful) ───────────────
  if (reading === 0 || confidence < 25) {
    try {
      const fullBuf   = await preprocessFull(imagePath);
      const result    = await tesseractRun(fullBuf, 11);  // PSM 11 = sparse text
      const fullText  = result.text;
      const fullConf  = result.confidence;
      const fullReading = extractReading(fullText);

      console.log(`📄 [Full pass] "${fullText}" | conf: ${fullConf.toFixed(1)}% | reading: ${fullReading}`);

      // Only accept full-image result if it looks more reliable
      if (fullReading > 0 && (reading === 0 || fullConf > confidence + 15)) {
        reading    = fullReading;
        confidence = fullConf;
        rawText    = fullText;
      }
    } catch (e) {
      console.warn('⚠️  Full pass failed:', e.message);
    }
  }

  process.stdout.write('\n');
  return { reading, confidence, rawText };
}

// ─── Tampering Detection: Image analysis heuristics ──────────────────────────

/**
 * Basic tampering signals derived from image metadata and pixel analysis.
 *
 * For production you'd swap these with a trained YOLOv8 / ResNet model.
 * These heuristics catch the most common cases reliably without a GPU.
 */
async function detectTampering(imagePath) {
  const results = {
    magnetDetected: false,
    bypassWire: false,
    brokenSeal: false,
    reverseConnection: false,
    tamperingDetails: [],
  };

  try {
    const { data: pixels, info } = await sharp(imagePath)
      .resize(400, 400, { fit: 'inside' })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const { width, height, channels } = info;
    const totalPixels = width * height;

    let redPixels = 0;
    let darkPixels = 0;
    let brightPixels = 0;
    let edgeVariance = 0;

    for (let i = 0; i < pixels.length; i += channels) {
      const r = pixels[i];
      const g = pixels[i + 1] || 0;
      const b = pixels[i + 2] || 0;
      const brightness = (r + g + b) / 3;

      // Count anomalous red pixels (bypass wires are often red/orange)
      if (r > 150 && g < 80 && b < 80) redPixels++;

      // Dark region detection (shadows from magnets, covers)
      if (brightness < 40) darkPixels++;

      // Bright spot detection (reflections from metallic tampering)
      if (brightness > 240) brightPixels++;
    }

    const redRatio    = redPixels    / totalPixels;
    const darkRatio   = darkPixels   / totalPixels;
    const brightRatio = brightPixels / totalPixels;

    console.log(`Pixel ratios: red=${(redRatio*100).toFixed(1)}% dark=${(darkRatio*100).toFixed(1)}% bright=${(brightRatio*100).toFixed(1)}%`);

    // Bypass wire: raised from 0.08 to 0.18 so 2-3 small indicator LEDs
    // on a normal meter face do not trigger this flag.
    if (redRatio > 0.18) {
      results.bypassWire = true;
      results.tamperingDetails.push(
        `Suspicious red/orange region detected (${(redRatio * 100).toFixed(1)}% of image)`
      );
    }

    // Magnet / cover: raised from 0.35 to 0.50. A normally-lit meter
    // has some shadow areas but not more than 50% pure-dark pixels.
    if (darkRatio > 0.50) {
      results.magnetDetected = true;
      results.tamperingDetails.push(
        `Abnormal dark region detected (${(darkRatio * 100).toFixed(1)}% of image) - possible magnet/cover`
      );
    }

    // Broken seal: raised from 0.15 to 0.45. White meter bodies are
    // naturally bright; only flag when nearly half the image is blown out.
    if (brightRatio > 0.45) {
      results.brokenSeal = true;
      results.tamperingDetails.push(
        `Abnormal bright reflection (${(brightRatio * 100).toFixed(1)}% of image) - possible broken seal`
      );
    }

    // Reverse connection: raised from 0.60 to 0.70. Only trigger when
    // the image is almost entirely black (camera covered / reversed meter).
    if (darkRatio > 0.70) {
      results.reverseConnection = true;
      results.tamperingDetails.push('Severely underexposed image - meter may be reversed or covered');
    }

  } catch (err) {
    console.warn('⚠️  Tampering analysis failed:', err.message);
  }

  return results;
}

// ─── Risk Score Calculation ───────────────────────────────────────────────────

/**
 * Compute a risk score 0-100 based on OCR confidence + tampering signals.
 */
function calculateRiskScore({ ocrConfidence, ocrReading, tampering }) {
  let score = 0;

  // Low OCR confidence = unreadable / tampered display
  if (ocrConfidence < 30) score += 40;
  else if (ocrConfidence < 60) score += 20;
  else if (ocrConfidence < 80) score += 10;

  // Only penalise zero reading if OCR confidence was also reasonable,
  // otherwise it just means the image was unreadable - not tampering.
  if (ocrReading === 0 && ocrConfidence > 40) score += 15;

  // Each tampering type adds to risk
  if (tampering.magnetDetected) score += 30;
  if (tampering.bypassWire) score += 35;
  if (tampering.brokenSeal) score += 20;
  if (tampering.reverseConnection) score += 25;

  return Math.min(score, 100);   // cap at 100
}

/**
 * Map risk score to a scan status.
 */
function determineStatus(riskScore) {
  if (riskScore >= 70) return 'confirmed_theft';
  if (riskScore >= 40) return 'suspicious';
  return 'normal';
}

// ─── Main Export ─────────────────────────────────────────────────────────────

/**
 * analyzeImage(imagePath)
 *
 * Called by scanController.js.
 * Returns a result object matching what the controller expects.
 *
 * @param {string} imagePath  Absolute path to the uploaded image on disk
 * @returns {Promise<object>}
 */
export async function analyzeImage(imagePath) {
  const startTime = Date.now();

  console.log('\n🔬 Starting meter image analysis...');
  console.log('📁 Image path:', imagePath);

  // ── Step 1: OCR ────────────────────────────────────────────────────────────
  let ocrReading = 0;
  let ocrConfidence = 0;
  let rawOcrText = '';

  try {
    const ocrResult = await runOCR(imagePath);
    ocrReading = ocrResult.reading;
    ocrConfidence = ocrResult.confidence;
    rawOcrText = ocrResult.rawText;

    console.log(`✅ OCR complete: ${ocrReading} kWh (confidence: ${ocrConfidence.toFixed(1)}%)`);
  } catch (ocrError) {
    console.error('❌ OCR failed:', ocrError.message);
    ocrConfidence = 0;
  }

  // ── Step 2: Tampering detection ────────────────────────────────────────────
  const tampering = await detectTampering(imagePath);
  console.log('🔍 Tampering check:', tampering.tamperingDetails.length
    ? tampering.tamperingDetails.join(' | ')
    : 'No tampering detected');

  // ── Step 3: Risk scoring ───────────────────────────────────────────────────
  const riskScore = calculateRiskScore({ ocrConfidence, ocrReading, tampering });
  const status = determineStatus(riskScore);

  const processingTime = Date.now() - startTime;

  console.log(`📊 Risk score: ${riskScore}% → Status: ${status}`);
  console.log(`⏱️  Processing time: ${processingTime}ms\n`);

  return {
    // ── Fields the scanController saves to DB ──────────────────────────────
    ocrReading,                              // number: kWh reading from meter display
    ocrConfidence,                           // number: 0-100 OCR confidence
    magnetDetected: tampering.magnetDetected,
    bypassWire: tampering.bypassWire,
    brokenSeal: tampering.brokenSeal,
    reverseConnection: tampering.reverseConnection,
    riskScore,                               // number: 0-100
    status,                                  // 'normal' | 'suspicious' | 'confirmed_theft'
    aiModel: 'Tesseract-OCR + SharpCV',
    processingTime,

    // ── Extra detail stored in detectionDetails ────────────────────────────
    rawOcrText,
    tamperingDetails: tampering.tamperingDetails,
    analysisVersion: '2.0',
  };
}
