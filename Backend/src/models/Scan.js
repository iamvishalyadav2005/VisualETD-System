import mongoose from 'mongoose';

const scanSchema = new mongoose.Schema(
  {
    meter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meter',
      required: [true, 'Please provide meter ID'],
    },
    imagePath: {
      type: String,
      required: [true, 'Image path is required'],
    },
    imageUrl: {
      type: String,
    },
    // OCR Results
    ocrReading: {
      type: Number,
      default: 0,
    },
    ocrConfidence: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    // Tampering Detection
    magnetDetected: {
      type: Boolean,
      default: false,
    },
    bypassWire: {
      type: Boolean,
      default: false,
    },
    brokenSeal: {
      type: Boolean,
      default: false,
    },
    reverseConnection: {
      type: Boolean,
      default: false,
    },
    // Risk Assessment
    riskScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0,
    },
    status: {
      type: String,
      enum: ['normal', 'suspicious', 'confirmed_theft', 'under_review'],
      default: 'normal',
    },
    // AI Analysis
    aiModel: {
      type: String,
      default: 'YOLOv8-ResNet50',
    },
    processingTime: {
      type: Number, // in milliseconds
      default: 0,
    },
    detectionDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // User Info
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Verification
    verified: {
      type: Boolean,
      default: false,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    verificationNotes: {
      type: String,
      trim: true,
    },
    // Alert Created
    alertCreated: {
      type: Boolean,
      default: false,
    },
    alert: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Alert',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster queries
scanSchema.index({ meter: 1, createdAt: -1 });
scanSchema.index({ status: 1 });
scanSchema.index({ riskScore: -1 });

const Scan = mongoose.model('Scan', scanSchema);

export default Scan;