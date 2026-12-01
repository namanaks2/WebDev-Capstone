import { Router } from 'express';
import multer from 'multer';
import os from 'node:os';
import path from 'node:path';

import {
    compareUploadedRolls,
    cleanupTemporaryFiles,
    getComparisonSession,
    listComparisonSessions,
    validationResponse
} from '../controllers/roll.controller.js';
import { getAiReview, runAiReview } from '../controllers/aiReview.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import authorizeRoles from '../middleware/roleAuthorization.middleware.js';
import { MAX_UPLOAD_BYTES } from '../services/rollComparison.service.js';

const router = Router();
const upload = multer({
    dest: path.join(os.tmpdir(), 'votesuraksha-roll-uploads'),
    limits: {
        fileSize: MAX_UPLOAD_BYTES,
        files: 2,
        fields: 0,
        parts: 2
    }
});

const receiveRollFiles = upload.fields([
    { name: 'previous_file', maxCount: 1 },
    { name: 'current_file', maxCount: 1 }
]);
const protectedComparisonRoute = [
    authenticate,
    authorizeRoles('admin', 'reviewer'),
    receiveRollFiles,
    compareUploadedRolls
];

router.get('/rolls/sessions', authenticate, listComparisonSessions);
router.get('/rolls/sessions/:sessionId/ai-review', authenticate, getAiReview);
router.post(
    '/rolls/sessions/:sessionId/ai-review',
    authenticate,
    authorizeRoles('admin', 'reviewer'),
    runAiReview
);
router.get('/rolls/sessions/:sessionId', authenticate, getComparisonSession);
router.post('/rolls/compare', ...protectedComparisonRoute);
router.post('/uploads/compare', ...protectedComparisonRoute);

router.use(async (error, req, res, next) => {
    if (!(error instanceof multer.MulterError)) {
        return next(error);
    }

    try {
        await cleanupTemporaryFiles(req.files);
    } catch (cleanupError) {
        return next(cleanupError);
    }

    const field = error.field;
    const file = field === 'previous_file'
        ? 'previous'
        : field === 'current_file' ? 'current' : 'upload';
    const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'File exceeds the 50 MB upload limit.'
        : 'Unexpected file upload.';

    return res.status(422).json(validationResponse([
        { file, errors: [message] }
    ]));
});

export default router;
