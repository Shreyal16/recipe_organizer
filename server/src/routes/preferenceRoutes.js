import express from 'express';
import preferenceController from '../controllers/preferenceController.js';
import { requireAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { preferenceUpdateZodSchema } from '../utils/validationSchemas.js';

const router = express.Router();

router.use(requireAdmin);
router.get('/', preferenceController.getPreferences);
router.put('/', validate({ body: preferenceUpdateZodSchema }), preferenceController.updatePreferences);

export default router;
