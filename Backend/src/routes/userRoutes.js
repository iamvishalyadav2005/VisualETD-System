import express from 'express';
import {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getUserStats,
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';
import auditLog from '../middleware/auditLog.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorize('admin'));

// Routes
router.get('/stats/overview', getUserStats);

router.route('/').get(getUsers);

router
  .route('/:id')
  .get(getUser)
  .put(auditLog('update_user', 'user'), updateUser)
  .delete(auditLog('delete_user', 'user'), deleteUser);

export default router;