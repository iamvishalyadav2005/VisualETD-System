import express from 'express';
import { body } from 'express-validator';
import {
  createMeter,
  getMeters,
  getMeter,
  updateMeter,
  deleteMeter,
  getMeterStats,
} from '../controllers/meterController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validator.js';
import auditLog from '../middleware/auditLog.js';

const router = express.Router();

// Validation rules
const meterValidation = [
  body('meterId').trim().notEmpty().withMessage('Meter ID is required'),
  body('customerName').trim().notEmpty().withMessage('Customer name is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('address').trim().notEmpty().withMessage('Address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('pincode').trim().notEmpty().withMessage('Pincode is required'),
];

// Routes
router.get('/stats/overview', protect, getMeterStats);

router
  .route('/')
  .get(protect, getMeters)
  .post(
    protect,
    authorize('admin', 'operator'),
    meterValidation,
    validate,
    auditLog('create_meter', 'meter'),
    createMeter
  );

router
  .route('/:id')
  .get(protect, getMeter)
  .put(
    protect,
    authorize('admin', 'operator'),
    auditLog('update_meter', 'meter'),
    updateMeter
  )
  .delete(
    protect,
    authorize('admin'),
    auditLog('delete_meter', 'meter'),
    deleteMeter
  );

export default router;