import express from 'express';
import {
  getAlerts,
  getAlert,
  assignAlert,
  updateAlertStatus,
  getAlertStats,
} from '../controllers/alertController.js';
import { protect, authorize } from '../middleware/auth.js';
import auditLog from '../middleware/auditLog.js';

const router = express.Router();

// Routes
router.get('/stats/overview', protect, getAlertStats);

router.route('/').get(protect, getAlerts);

router.route('/:id').get(protect, getAlert);

router.put(
  '/:id/assign',
  protect,
  authorize('admin', 'operator'),
  auditLog('assign_alert', 'alert'),
  assignAlert
);

router.put(
  '/:id/status',
  protect,
  authorize('inspector', 'admin'),
  auditLog('update_alert', 'alert'),
  updateAlertStatus
);

export default router;