import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    reportType: {
      type: String,
      required: true,
      enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annual', 'custom', 'revenue_recovery'],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    data: {
      totalMeters: { type: Number, default: 0 },
      activeMeters: { type: Number, default: 0 },
      inactiveMeters: { type: Number, default: 0 },
      totalScans: { type: Number, default: 0 },
      suspiciousScans: { type: Number, default: 0 },
      confirmedTheft: { type: Number, default: 0 },
      alertsCreated: { type: Number, default: 0 },
      alertsResolved: { type: Number, default: 0 },
      averageRiskScore: { type: Number, default: 0 },
      detectionAccuracy: { type: Number, default: 0 },
      estimatedLoss: { type: Number, default: 0 },
      revenueRecovered: { type: Number, default: 0 },
      inspectionsCompleted: { type: Number, default: 0 },
      topRiskyZones: { type: [String], default: [] },
      tamperingTypes: { type: mongoose.Schema.Types.Mixed, default: {} },
      dailyTrend: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    summary: {
      type: String,
      trim: true,
    },
    insights: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'final', 'archived'],
      default: 'final',
    },
    filePath: {
      type: String,
      trim: true,
    },
    fileUrl: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
reportSchema.index({ reportType: 1, createdAt: -1 });
reportSchema.index({ generatedBy: 1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;