import ComparisonSession from '../models/ComparisonSession.js';
import {
    MlServiceError,
    requestMlReview,
    serializeMlReview
} from '../services/mlReview.service.js';

export const getAiReview = async (req, res, next) => {
    try {
        const session = await ComparisonSession.findOne({
            sessionId: req.params.sessionId
        })
            .select('sessionId aiReview zoneStats')
            .lean();

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Comparison session not found.'
            });
        }

        return res.status(200).json({
            success: true,
            sessionId: session.sessionId,
            aiReview: serializeMlReview(session.aiReview, session.zoneStats || [])
        });
    } catch (error) {
        return next(error);
    }
};

export const runAiReview = async (req, res, next) => {
    try {
        const session = await ComparisonSession.findOne({
            sessionId: req.params.sessionId
        })
            .select('sessionId zoneStats')
            .lean();

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Comparison session not found.'
            });
        }

        const aiReview = await requestMlReview(session.sessionId, session.zoneStats);
        const update = await ComparisonSession.updateOne(
            { sessionId: session.sessionId },
            { $set: { aiReview } }
        );
        if (update.matchedCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Comparison session not found.'
            });
        }

        return res.status(200).json({
            success: true,
            sessionId: session.sessionId,
            aiReview
        });
    } catch (error) {
        if (error instanceof MlServiceError) {
            return res.status(error.status).json({
                success: false,
                message: error.message
            });
        }
        return next(error);
    }
};
