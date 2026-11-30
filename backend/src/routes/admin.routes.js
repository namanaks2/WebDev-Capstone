import { Router } from 'express';

import { createUser, listUsers, updateUser } from '../controllers/admin.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import authorizeRoles from '../middleware/roleAuthorization.middleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));
router.get('/users', listUsers);
router.post('/users', createUser);
router.patch('/users/:userId', updateUser);

export default router;
