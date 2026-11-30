import { Router } from 'express';

const router = Router();

router.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'VoteSuraksha backend is running.',
        service: 'backend',
        timestamp: new Date().toISOString()
    });
});

export default router;
