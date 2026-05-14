import Report from '../models/Report.js';
import Meter from '../models/Meter.js';
import Scan from '../models/Scan.js';
import Alert from '../models/Alert.js';

/**
 * @desc    Generate daily report
 * @route   GET /api/reports/daily
 * @access  Private
 */
export const getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;
    const reportDate = date ? new Date(date) : new Date();
    const startDate = new Date(reportDate.setHours(0, 0, 0, 0));
    const endDate = new Date(reportDate.setHours(23, 59, 59, 999));

    // Gather statistics
    const totalScans = await Scan.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const suspiciousScans = await Scan.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
      status: { $in: ['suspicious', 'confirmed_theft'] },
    });

    const alertsCreated = await Alert.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const alertsResolved = await Alert.countDocuments({
      resolvedAt: { $gte: startDate, $lte: endDate },
    });

    const avgRiskScore = await Scan.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          avgRisk: { $avg: '$riskScore' },
        },
      },
    ]);

    const tamperingTypes = await Scan.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          magnet: { $sum: { $cond: ['$magnetDetected', 1, 0] } },
          bypass: { $sum: { $cond: ['$bypassWire', 1, 0] } },
          seal: { $sum: { $cond: ['$brokenSeal', 1, 0] } },
        },
      },
    ]);

    const reportData = {
      reportType: 'daily',
      title: `Daily Theft Detection Report - ${startDate.toDateString()}`,
      startDate,
      endDate,
      generatedBy: req.user._id,
      data: {
        totalScans,
        suspiciousScans,
        confirmedTheft: await Scan.countDocuments({
          createdAt: { $gte: startDate, $lte: endDate },
          status: 'confirmed_theft',
        }),
        alertsCreated,
        alertsResolved,
        averageRiskScore: avgRiskScore[0]?.avgRisk || 0,
        tamperingTypes: tamperingTypes[0] || {},
      },
      summary: `${totalScans} scans processed, ${suspiciousScans} suspicious cases detected, ${alertsResolved} alerts resolved.`,
    };

    res.status(200).json({
      success: true,
      data: reportData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Generate weekly report
 * @route   GET /api/reports/weekly
 * @access  Private
 */
export const getWeeklyReport = async (req, res) => {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const totalScans = await Scan.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const suspiciousScans = await Scan.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
      status: { $in: ['suspicious', 'confirmed_theft'] },
    });

    const alertsCreated = await Alert.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const alertsResolved = await Alert.countDocuments({
      resolvedAt: { $gte: startDate, $lte: endDate },
    });

    const inspectionsCompleted = await Alert.countDocuments({
      inspectionCompleted: { $gte: startDate, $lte: endDate },
    });

    // Daily breakdown
    const dailyTrend = await Scan.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
          suspicious: {
            $sum: {
              $cond: [{ $in: ['$status', ['suspicious', 'confirmed_theft']] }, 1, 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const topRiskyZones = await Scan.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          status: { $in: ['suspicious', 'confirmed_theft'] },
        },
      },
      {
        $lookup: {
          from: 'meters',
          localField: 'meter',
          foreignField: '_id',
          as: 'meterInfo',
        },
      },
      { $unwind: '$meterInfo' },
      {
        $group: {
          _id: '$meterInfo.city',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    const reportData = {
      reportType: 'weekly',
      title: `Weekly Theft Detection Report - ${startDate.toDateString()} to ${endDate.toDateString()}`,
      startDate,
      endDate,
      generatedBy: req.user._id,
      data: {
        totalScans,
        suspiciousScans,
        confirmedTheft: await Scan.countDocuments({
          createdAt: { $gte: startDate, $lte: endDate },
          status: 'confirmed_theft',
        }),
        alertsCreated,
        alertsResolved,
        inspectionsCompleted,
        dailyTrend,
        topRiskyZones: topRiskyZones.map((z) => z._id),
      },
      summary: `Weekly summary: ${totalScans} scans, ${suspiciousScans} suspicious cases, ${inspectionsCompleted} inspections completed.`,
    };

    res.status(200).json({
      success: true,
      data: reportData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Generate monthly report
 * @route   GET /api/reports/monthly
 * @access  Private
 */
export const getMonthlyReport = async (req, res) => {
  try {
    const { year, month } = req.query;
    const reportYear = year ? parseInt(year) : new Date().getFullYear();
    const reportMonth = month ? parseInt(month) - 1 : new Date().getMonth();

    const startDate = new Date(reportYear, reportMonth, 1);
    const endDate = new Date(reportYear, reportMonth + 1, 0, 23, 59, 59);

    const totalMeters = await Meter.countDocuments();
    const activeMeters = await Meter.countDocuments({ status: 'active' });

    const totalScans = await Scan.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const suspiciousScans = await Scan.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
      status: { $in: ['suspicious', 'confirmed_theft'] },
    });

    const confirmedTheft = await Scan.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
      status: 'confirmed_theft',
    });

    const alertsCreated = await Alert.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const alertsResolved = await Alert.countDocuments({
      resolvedAt: { $gte: startDate, $lte: endDate },
    });

    const avgRiskScore = await Scan.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          avgRisk: { $avg: '$riskScore' },
        },
      },
    ]);

    const totalLoss = await Alert.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$financialLoss' },
        },
      },
    ]);

    const reportData = {
      reportType: 'monthly',
      title: `Monthly Report - ${startDate.toLocaleString('default', {
        month: 'long',
        year: 'numeric',
      })}`,
      startDate,
      endDate,
      generatedBy: req.user._id,
      data: {
        totalMeters,
        activeMeters,
        totalScans,
        suspiciousScans,
        confirmedTheft,
        alertsCreated,
        alertsResolved,
        averageRiskScore: avgRiskScore[0]?.avgRisk || 0,
        estimatedLoss: totalLoss[0]?.total || 0,
      },
      insights: [
        `${((suspiciousScans / totalScans) * 100).toFixed(1)}% of scans flagged as suspicious`,
        `${alertsResolved} out of ${alertsCreated} alerts resolved this month`,
        `Average risk score: ${(avgRiskScore[0]?.avgRisk || 0).toFixed(1)}%`,
      ],
    };

    res.status(200).json({
      success: true,
      data: reportData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Generate revenue recovery report
 * @route   GET /api/reports/revenue-recovery
 * @access  Private
 */
export const getRevenueRecoveryReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 3));
    const end = endDate ? new Date(endDate) : new Date();

    // Calculate total financial loss detected
    const financialImpact = await Alert.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: 'resolved',
        },
      },
      {
        $group: {
          _id: null,
          totalLoss: { $sum: '$financialLoss' },
          count: { $sum: 1 },
        },
      },
    ]);

    const theftCases = await Scan.countDocuments({
      createdAt: { $gte: start, $lte: end },
      status: 'confirmed_theft',
    });

    const resolvedCases = await Alert.countDocuments({
      resolvedAt: { $gte: start, $lte: end },
      status: 'resolved',
    });

    // Monthly breakdown
    const monthlyRecovery = await Alert.aggregate([
      {
        $match: {
          resolvedAt: { $gte: start, $lte: end },
          status: 'resolved',
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$resolvedAt' },
            month: { $month: '$resolvedAt' },
          },
          recovered: { $sum: '$financialLoss' },
          cases: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const reportData = {
      reportType: 'revenue_recovery',
      title: 'Revenue Recovery Report',
      startDate: start,
      endDate: end,
      generatedBy: req.user._id,
      data: {
        totalLoss: financialImpact[0]?.totalLoss || 0,
        theftCasesDetected: theftCases,
        casesResolved: resolvedCases,
        revenueRecovered: financialImpact[0]?.totalLoss || 0,
        monthlyBreakdown: monthlyRecovery,
      },
      summary: `Detected ${theftCases} theft cases, recovered ₹${(
        financialImpact[0]?.totalLoss || 0
      ).toLocaleString()} in revenue.`,
      recommendations: [
        'Continue intensive monitoring in high-risk zones',
        'Deploy additional inspectors to handle pending alerts',
        'Implement preventive measures in recurring theft locations',
      ],
    };

    res.status(200).json({
      success: true,
      data: reportData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Save report to database
 * @route   POST /api/reports/save
 * @access  Private (Admin)
 */
export const saveReport = async (req, res) => {
  try {
    const report = await Report.create({
      ...req.body,
      generatedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Report saved successfully',
      data: report,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get all saved reports
 * @route   GET /api/reports
 * @access  Private
 */
export const getSavedReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, reportType } = req.query;

    const query = {};
    if (reportType) query.reportType = reportType;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const reports = await Report.find(query)
      .populate('generatedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Report.countDocuments(query);

    res.status(200).json({
      success: true,
      data: reports,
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