import express from 'express';
import authController from '../controllers/authController.js';
import validate from '../middleware/validate.js';
import { loginLimiter } from '../middleware/rateLimiter.js';
import { adminLoginZodSchema } from '../utils/validationSchemas.js';

const router = express.Router();

router.get('/me', authController.getSession);
router.post('/login', loginLimiter, validate({ body: adminLoginZodSchema }), authController.login);
router.post('/logout', authController.logout);

export default router;
