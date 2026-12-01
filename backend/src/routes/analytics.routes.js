import { Router } from 'express';

import { getAnalytics } from '../controllers/analytics.controller.js';
import authenticate from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticate, getAnalytics);

export default router;
