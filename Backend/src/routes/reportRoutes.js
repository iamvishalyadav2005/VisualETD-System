import express from 'express';
import {
  getDailyReport,
  getWeeklyReport,
  getMonthlyReport,
  getRevenueRecoveryReport,
  saveReport,
  getSavedReports,
} from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/auth.js';
import auditLog from '../middleware/auditLog.js';

const router = express.Router();

// Routes
router.get('/daily', protect, getDailyReport);
router.get('/weekly', protect, getWeeklyReport);
router.get('/monthly', protect, getMonthlyReport);
router.get('/revenue-recovery', protect, getRevenueRecoveryReport);

router
  .route('/')
  .get(protect, getSavedReports)
  .post(
    protect,
    authorize('admin'),
    auditLog('generate_report', 'report'),
    saveReport
  );

export default router;