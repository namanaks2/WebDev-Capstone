import { Router } from 'express';

import { answerQuestion } from '../controllers/chat.controller.js';
import authenticate from '../middleware/auth.middleware.js';

const router = Router();

router.post('/', authenticate, answerQuestion);

export default router;
