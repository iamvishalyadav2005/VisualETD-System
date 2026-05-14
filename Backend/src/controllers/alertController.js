import Alert from '../models/Alert.js';
import Meter from '../models/Meter.js';
import Scan from '../models/Scan.js';

/**
 * @desc    Get all alerts with filters
 * @route   GET /api/alerts
 * @access  Private
 */
export const getAlerts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      severity,
      assignedInspector,
      meterId,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    // Build query
    const query = {};

    if (status) query.status = status;
    if (severity) query.severity = severity;
    if (assignedInspector) query.assignedInspector = assignedInspector;

    if (meterId) {
      const meter = await Meter.findOne({ meterId });
      if (meter) query.meter = meter._id;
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
    const alerts = await Alert.find(query)
      .populate('meter', 'meterId customerName address city state phone')
      .populate('scan', 'riskScore status ocrReading')
      .populate('assignedInspector', 'name email phone')
      .populate('assignedBy', 'name email')
      .populate('resolvedBy', 'name email')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Alert.countDocuments(query);

    res.status(200).json({
      success: true,
      data: alerts,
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
 * @desc    Get single alert by ID
 * @route   GET /api/alerts/:id
 * @access  Private
 */
export const getAlert = async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('meter')
      .populate('scan')
      .populate('assignedInspector', 'name email phone department')
      .populate('assignedBy', 'name email')
      .populate('resolvedBy', 'name email');

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found',
      });
    }

    res.status(200).json({
      success: true,
      data: alert,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Assign alert to inspector
 * @route   PUT /api/alerts/:id/assign
 * @access  Private (Admin, Operator)
 */
export const assignAlert = async (req, res) => {
  try {
    const { inspectorId, inspectionScheduled } = req.body;

    const alert = await Alert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found',
      });
    }

    alert.assignedInspector = inspectorId;
    alert.assignedAt = Date.now();
    alert.assignedBy = req.user._id;
    alert.status = 'in_progress';

    if (inspectionScheduled) {
      alert.inspectionScheduled = new Date(inspectionScheduled);
    }

    await alert.save();

    // Emit real-time update via Socket.IO
    if (req.app.get('io')) {
      req.app.get('io').emit('alert-assigned', {
        alertId: alert._id,
        inspectorId,
      });
    }

    const populatedAlert = await Alert.findById(alert._id)
      .populate('meter')
      .populate('assignedInspector', 'name email phone')
      .populate('assignedBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Alert assigned successfully',
      data: populatedAlert,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Update alert status
 * @route   PUT /api/alerts/:id/status
 * @access  Private (Inspector, Admin)
 */
export const updateAlertStatus = async (req, res) => {
  try {
    const { status, resolutionNotes, actionTaken, financialLoss } = req.body;

    const alert = await Alert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found',
      });
    }

    alert.status = status;

    if (resolutionNotes) alert.resolutionNotes = resolutionNotes;
    if (actionTaken) alert.actionTaken = actionTaken;
    if (financialLoss) alert.financialLoss = financialLoss;

    if (status === 'resolved' || status === 'false_positive') {
      alert.resolvedBy = req.user._id;
      alert.resolvedAt = Date.now();
      alert.inspectionCompleted = Date.now();
    }

    await alert.save();

    // Emit real-time update
    if (req.app.get('io')) {
      req.app.get('io').emit('alert-updated', {
        alertId: alert._id,
        status,
      });
    }

    const populatedAlert = await Alert.findById(alert._id)
      .populate('meter')
      .populate('scan')
      .populate('assignedInspector', 'name email')
      .populate('resolvedBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Alert status updated successfully',
      data: populatedAlert,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get alert statistics
 * @route   GET /api/alerts/stats/overview
 * @access  Private
 */
export const getAlertStats = async (req, res) => {
  try {
    const totalAlerts = await Alert.countDocuments();
    const openAlerts = await Alert.countDocuments({ status: 'open' });
    const inProgressAlerts = await Alert.countDocuments({ status: 'in_progress' });
    const resolvedAlerts = await Alert.countDocuments({ status: 'resolved' });

    const severityDistribution = await Alert.aggregate([
      {
        $group: {
          _id: '$severity',
          count: { $sum: 1 },
        },
      },
    ]);

    const averageResolutionTime = await Alert.aggregate([
      {
        $match: {
          status: 'resolved',
          resolvedAt: { $exists: true },
        },
      },
      {
        $project: {
          resolutionTime: {
            $divide: [
              { $subtract: ['$resolvedAt', '$createdAt'] },
              1000 * 60 * 60, // Convert to hours
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionTime: { $avg: '$resolutionTime' },
        },
      },
    ]);

    const totalFinancialLoss = await Alert.aggregate([
      {
        $group: {
          _id: null,
          totalLoss: { $sum: '$financialLoss' },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalAlerts,
        openAlerts,
        inProgressAlerts,
        resolvedAlerts,
        severityDistribution,
        averageResolutionTime: averageResolutionTime[0]?.avgResolutionTime || 0,
        totalFinancialLoss: totalFinancialLoss[0]?.totalLoss || 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};