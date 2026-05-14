import Scan from '../models/Scan.js';
import Meter from '../models/Meter.js';
import Alert from '../models/Alert.js';
import { analyzeImage } from '../utils/aiService.js';
import { sendAlertEmail } from '../utils/emailService.js';

/**
 * @desc    Upload meter image and analyze
 * @route   POST /api/scans/upload
 * @access  Private
 */
export const uploadScan = async (req, res) => {
  try {
    const { meterId } = req.body;

    // Validate file upload
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image file',
      });
    }

    // Find meter
    const meter = await Meter.findOne({ meterId });
    if (!meter) {
      return res.status(404).json({
        success: false,
        message: 'Meter not found',
      });
    }

    // Get image path
    const imagePath = req.file.path;
    const imageUrl = `/uploads/${req.file.filename}`;

    console.log('📸 Analyzing image:', imagePath);

    // Send to AI service for analysis
    const aiResult = await analyzeImage(imagePath);

    console.log('🤖 AI Analysis Result:', aiResult);

    // Create scan record
    const scan = await Scan.create({
      meter: meter._id,
      imagePath,
      imageUrl,
      ocrReading: aiResult.ocrReading || 0,
      ocrConfidence: aiResult.ocrConfidence || 0,
      magnetDetected: aiResult.magnetDetected || false,
      bypassWire: aiResult.bypassWire || false,
      brokenSeal: aiResult.brokenSeal || false,
      reverseConnection: aiResult.reverseConnection || false,
      riskScore: aiResult.riskScore || 0,
      status: aiResult.status || 'normal',
      aiModel: aiResult.aiModel || 'YOLOv8-ResNet50',
      processingTime: aiResult.processingTime || 0,
      detectionDetails: aiResult,
      uploadedBy: req.user._id,
    });

    // Update meter stats
    meter.totalScans += 1;
    meter.lastReadingDate = Date.now();
    meter.lastReadingValue = aiResult.ocrReading || 0;

    if (scan.status === 'suspicious' || scan.status === 'confirmed_theft') {
      meter.suspiciousScans += 1;
    }

    await meter.save();

    // Create alert if risk score exceeds threshold
    const riskThreshold = parseInt(process.env.RISK_SCORE_THRESHOLD) || 70;

    if (scan.riskScore >= riskThreshold) {
      const tamperingTypes = [];
      if (scan.magnetDetected) tamperingTypes.push('magnet');
      if (scan.bypassWire) tamperingTypes.push('bypass_wire');
      if (scan.brokenSeal) tamperingTypes.push('broken_seal');
      if (scan.reverseConnection) tamperingTypes.push('reverse_connection');

      let severity = 'medium';
      if (scan.riskScore >= 90) severity = 'critical';
      else if (scan.riskScore >= 80) severity = 'high';

      const alert = await Alert.create({
        meter: meter._id,
        scan: scan._id,
        severity,
        title: `${severity.toUpperCase()} Alert: Energy Theft Detected`,
        message: `Tampering detected on meter ${meter.meterId}. Risk score: ${scan.riskScore}%`,
        tamperingType: tamperingTypes,
        riskScore: scan.riskScore,
        status: 'open',
        priority: scan.riskScore >= 90 ? 5 : scan.riskScore >= 80 ? 4 : 3,
        assignedInspector: meter.assignedInspector,
      });

      // Update scan with alert reference
      scan.alertCreated = true;
      scan.alert = alert._id;
      await scan.save();

      // Send email notification
      try {
        const emailResult = await sendAlertEmail(alert, meter, scan);
        if (emailResult.success) {
          alert.emailSent = true;
          alert.emailSentAt = Date.now();
          await alert.save();
        }
      } catch (emailError) {
        console.error('Email send error:', emailError);
      }

      // Emit real-time alert via Socket.IO
      if (req.app.get('io')) {
        req.app.get('io').emit('new-alert', {
          alert,
          meter: {
            meterId: meter.meterId,
            customerName: meter.customerName,
            city: meter.city,
            state: meter.state,
          },
          scan: {
            riskScore: scan.riskScore,
            status: scan.status,
          },
        });
      }

      console.log('🚨 Alert created:', alert._id);
    }

    // Populate and return full response
    const populatedScan = await Scan.findById(scan._id)
      .populate('meter', 'meterId customerName city state')
      .populate('uploadedBy', 'name email')
      .populate('alert');

    res.status(201).json({
      success: true,
      message: 'Image uploaded and analyzed successfully',
      data: populatedScan,
    });
  } catch (error) {
    console.error('Scan upload error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get all scans with filters
 * @route   GET /api/scans
 * @access  Private
 */
export const getScans = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      meterId,
      status,
      minRiskScore,
      maxRiskScore,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    // Build query
    const query = {};

    if (meterId) {
      const meter = await Meter.findOne({ meterId });
      if (meter) query.meter = meter._id;
    }

    if (status) query.status = status;

    if (minRiskScore || maxRiskScore) {
      query.riskScore = {};
      if (minRiskScore) query.riskScore.$gte = parseInt(minRiskScore);
      if (maxRiskScore) query.riskScore.$lte = parseInt(maxRiskScore);
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Execute query
    const scans = await Scan.find(query)
      .populate('meter', 'meterId customerName city state phone')
      .populate('uploadedBy', 'name email')
      .populate('alert', 'severity status')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Scan.countDocuments(query);

    res.status(200).json({
      success: true,
      data: scans,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get single scan by ID
 * @route   GET /api/scans/:id
 * @access  Private
 */
export const getScan = async (req, res) => {
  try {
    const scan = await Scan.findById(req.params.id)
      .populate('meter')
      .populate('uploadedBy', 'name email')
      .populate('verifiedBy', 'name email')
      .populate('alert');

    if (!scan) {
      return res.status(404).json({
        success: false,
        message: 'Scan not found',
      });
    }

    res.status(200).json({
      success: true,
      data: scan,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Verify scan
 * @route   PUT /api/scans/:id/verify
 * @access  Private (Inspector, Admin)
 */
export const verifyScan = async (req, res) => {
  try {
    const { verified, verificationNotes } = req.body;

    const scan = await Scan.findById(req.params.id);

    if (!scan) {
      return res.status(404).json({
        success: false,
        message: 'Scan not found',
      });
    }

    scan.verified = verified;
    scan.verifiedBy = req.user._id;
    scan.verifiedAt = Date.now();
    scan.verificationNotes = verificationNotes;

    await scan.save();

    res.status(200).json({
      success: true,
      message: 'Scan verified successfully',
      data: scan,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get scan statistics
 * @route   GET /api/scans/stats/overview
 * @access  Private
 */
export const getScanStats = async (req, res) => {
  try {
    const totalScans = await Scan.countDocuments();
    const normalScans = await Scan.countDocuments({ status: 'normal' });
    const suspiciousScans = await Scan.countDocuments({ status: 'suspicious' });
    const confirmedTheft = await Scan.countDocuments({ status: 'confirmed_theft' });

    const averageRiskScore = await Scan.aggregate([
      {
        $group: {
          _id: null,
          avgRiskScore: { $avg: '$riskScore' },
          avgOcrConfidence: { $avg: '$ocrConfidence' },
        },
      },
    ]);

    const tamperingDistribution = await Scan.aggregate([
      {
        $match: {
          $or: [
            { magnetDetected: true },
            { bypassWire: true },
            { brokenSeal: true },
            { reverseConnection: true },
          ],
        },
      },
      {
        $group: {
          _id: null,
          magnetDetected: { $sum: { $cond: ['$magnetDetected', 1, 0] } },
          bypassWire: { $sum: { $cond: ['$bypassWire', 1, 0] } },
          brokenSeal: { $sum: { $cond: ['$brokenSeal', 1, 0] } },
          reverseConnection: { $sum: { $cond: ['$reverseConnection', 1, 0] } },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalScans,
        normalScans,
        suspiciousScans,
        confirmedTheft,
        averageRiskScore: averageRiskScore[0]?.avgRiskScore || 0,
        averageOcrConfidence: averageRiskScore[0]?.avgOcrConfidence || 0,
        tamperingDistribution: tamperingDistribution[0] || {},
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};