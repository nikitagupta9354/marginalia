import { Router } from 'express';
import { register, login, logout, me, updatePreferences } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', me);
router.patch('/preferences', protect, updatePreferences);

export default router;
