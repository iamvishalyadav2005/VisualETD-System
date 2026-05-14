import Meter from '../models/Meter.js';
import Scan from '../models/Scan.js';
import Alert from '../models/Alert.js';

/**
 * @desc    Get dashboard overview statistics
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
export const getDashboardStats = async (req, res) => {
  try {
    // Get meter statistics
    const totalMeters = await Meter.countDocuments();
    const activeMeters = await Meter.countDocuments({ status: 'active' });
    const inactiveMeters = await Meter.countDocuments({ status: 'inactive' });

    // Get scan statistics
    const totalScans = await Scan.countDocuments();
    const suspiciousScans = await Scan.countDocuments({ status: 'suspicious' });
    const confirmedTheft = await Scan.countDocuments({ status: 'confirmed_theft' });
    const normalScans = await Scan.countDocuments({ status: 'normal' });

    // Get alert statistics
    const totalAlerts = await Alert.countDocuments();
    const openAlerts = await Alert.countDocuments({ status: 'open' });
    const resolvedAlerts = await Alert.countDocuments({ status: 'resolved' });

    // Calculate detection accuracy
    const totalVerifiedScans = await Scan.countDocuments({ verified: true });
    const correctDetections = await Scan.countDocuments({
      verified: true,
      status: { $in: ['suspicious', 'confirmed_theft'] },
    });
    const detectionAccuracy =
      totalVerifiedScans > 0 ? ((correctDetections / totalVerifiedScans) * 100).toFixed(1) : 0;

    // Average risk score
    const riskScoreAvg = await Scan.aggregate([
      {
        $group: {
          _id: null,
          avgRiskScore: { $avg: '$riskScore' },
        },
      },
    ]);

    // Today's stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayScans = await Scan.countDocuments({
      createdAt: { $gte: today },
    });

    const todayAlerts = await Alert.countDocuments({
      createdAt: { $gte: today },
    });

    res.status(200).json({
      success: true,
      data: {
        meters: {
          total: totalMeters,
          active: activeMeters,
          inactive: inactiveMeters,
        },
        scans: {
          total: totalScans,
          normal: normalScans,
          suspicious: suspiciousScans,
          confirmedTheft,
          today: todayScans,
        },
        alerts: {
          total: totalAlerts,
          open: openAlerts,
          resolved: resolvedAlerts,
          today: todayAlerts,
        },
        performance: {
          detectionAccuracy: parseFloat(detectionAccuracy),
          averageRiskScore: riskScoreAvg[0]?.avgRiskScore || 0,
        },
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
 * @desc    Get monthly theft detection trend
 * @route   GET /api/dashboard/monthly-trend
 * @access  Private
 */
export const getMonthlyTrend = async (req, res) => {
  try {
    const { months = 6 } = req.query;

    const monthsAgo = new Date();
    monthsAgo.setMonth(monthsAgo.getMonth() - parseInt(months));

    const trend = await Scan.aggregate([
      {
        $match: {
          createdAt: { $gte: monthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          totalScans: { $sum: 1 },
          suspiciousScans: {
            $sum: { $cond: [{ $eq: ['$status', 'suspicious'] }, 1, 0] },
          },
          confirmedTheft: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed_theft'] }, 1, 0] },
          },
          avgRiskScore: { $avg: '$riskScore' },
        },
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 },
      },
    ]);

    // Format the data
    const formattedTrend = trend.map((item) => ({
      month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
      totalScans: item.totalScans,
      suspiciousScans: item.suspiciousScans,
      confirmedTheft: item.confirmedTheft,
      avgRiskScore: parseFloat(item.avgRiskScore.toFixed(2)),
    }));

    res.status(200).json({
      success: true,
      data: formattedTrend,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get status distribution (pie chart data)
 * @route   GET /api/dashboard/status-distribution
 * @access  Private
 */
export const getStatusDistribution = async (req, res) => {
  try {
    const distribution = await Scan.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const total = distribution.reduce((sum, item) => sum + item.count, 0);

    const formattedDistribution = distribution.map((item) => ({
      status: item._id,
      count: item.count,
      percentage: total > 0 ? ((item.count / total) * 100).toFixed(2) : 0,
    }));

    res.status(200).json({
      success: true,
      data: formattedDistribution,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get risk heatmap by region
 * @route   GET /api/dashboard/risk-heatmap
 * @access  Private
 */
export const getRiskHeatmap = async (req, res) => {
  try {
    const heatmap = await Scan.aggregate([
      {
        $lookup: {
          from: 'meters',
          localField: 'meter',
          foreignField: '_id',
          as: 'meterData',
        },
      },
      {
        $unwind: '$meterData',
      },
      {
        $group: {
          _id: {
            city: '$meterData.city',
            state: '$meterData.state',
          },
          totalScans: { $sum: 1 },
          suspiciousCount: {
            $sum: {
              $cond: [
                {
                  $in: ['$status', ['suspicious', 'confirmed_theft']],
                },
                1,
                0,
              ],
            },
          },
          avgRiskScore: { $avg: '$riskScore' },
          maxRiskScore: { $max: '$riskScore' },
        },
      },
      {
        $project: {
          _id: 0,
          city: '$_id.city',
          state: '$_id.state',
          totalScans: 1,
          suspiciousCount: 1,
          riskLevel: {
            $cond: [
              { $gte: ['$avgRiskScore', 70] },
              'high',
              {
                $cond: [{ $gte: ['$avgRiskScore', 50] }, 'medium', 'low'],
              },
            ],
          },
          avgRiskScore: { $round: ['$avgRiskScore', 2] },
          maxRiskScore: 1,
        },
      },
      {
        $sort: { avgRiskScore: -1 },
      },
      {
        $limit: 20,
      },
    ]);

    res.status(200).json({
      success: true,
      data: heatmap,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get tampering types distribution
 * @route   GET /api/dashboard/tampering-types
 * @access  Private
 */
export const getTamperingTypes = async (req, res) => {
  try {
    const tamperingData = await Scan.aggregate([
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

    const result = tamperingData[0] || {
      magnetDetected: 0,
      bypassWire: 0,
      brokenSeal: 0,
      reverseConnection: 0,
    };

    const total =
      result.magnetDetected +
      result.bypassWire +
      result.brokenSeal +
      result.reverseConnection;

    res.status(200).json({
      success: true,
      data: {
        magnetDetected: {
          count: result.magnetDetected,
          percentage: total > 0 ? ((result.magnetDetected / total) * 100).toFixed(2) : 0,
        },
        bypassWire: {
          count: result.bypassWire,
          percentage: total > 0 ? ((result.bypassWire / total) * 100).toFixed(2) : 0,
        },
        brokenSeal: {
          count: result.brokenSeal,
          percentage: total > 0 ? ((result.brokenSeal / total) * 100).toFixed(2) : 0,
        },
        reverseConnection: {
          count: result.reverseConnection,
          percentage: total > 0 ? ((result.reverseConnection / total) * 100).toFixed(2) : 0,
        },
        total,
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
 * @desc    Get recent activity feed
 * @route   GET /api/dashboard/recent-activity
 * @access  Private
 */
export const getRecentActivity = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Get recent scans
    const recentScans = await Scan.find()
      .populate('meter', 'meterId customerName city')
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit) / 2);

    // Get recent alerts
    const recentAlerts = await Alert.find()
      .populate('meter', 'meterId customerName city')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit) / 2);

    // Combine and format
    const activity = [
      ...recentScans.map((scan) => ({
        type: 'scan',
        timestamp: scan.createdAt,
        message: `Scan uploaded for meter ${scan.meter?.meterId || 'Unknown'}`,
        status: scan.status,
        riskScore: scan.riskScore,
      })),
      ...recentAlerts.map((alert) => ({
        type: 'alert',
        timestamp: alert.createdAt,
        message: alert.title,
        severity: alert.severity,
        status: alert.status,
      })),
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.status(200).json({
      success: true,
      data: activity.slice(0, parseInt(limit)),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};