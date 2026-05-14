import express from 'express';
import {
  uploadScan,
  getScans,
  getScan,
  verifyScan,
  getScanStats,
} from '../controllers/scanController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../middleware/upload.js';
import auditLog from '../middleware/auditLog.js';

const router = express.Router();

// Routes
router.get('/stats/overview', protect, getScanStats);

router
  .route('/')
  .get(protect, getScans);

router.post(
  '/upload',
  protect,
  uploadSingle,
  handleUploadError,
  auditLog('upload_scan', 'scan'),
  uploadScan
);

router
  .route('/:id')
  .get(protect, getScan);

router.put(
  '/:id/verify',
  protect,
  authorize('inspector', 'admin'),
  auditLog('verify_scan', 'scan'),
  verifyScan
);

export default router;