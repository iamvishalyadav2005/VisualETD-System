import express from 'express';
import {
  getDashboardStats,
  getMonthlyTrend,
  getStatusDistribution,
  getRiskHeatmap,
  getTamperingTypes,
  getRecentActivity,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Routes
router.get('/stats', protect, getDashboardStats);
router.get('/monthly-trend', protect, getMonthlyTrend);
router.get('/status-distribution', protect, getStatusDistribution);
router.get('/risk-heatmap', protect, getRiskHeatmap);
router.get('/tampering-types', protect, getTamperingTypes);
router.get('/recent-activity', protect, getRecentActivity);

export default router;