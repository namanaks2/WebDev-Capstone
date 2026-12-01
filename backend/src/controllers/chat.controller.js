import ComparisonSession from '../models/ComparisonSession.js';
import {
    createChatContext,
    MAX_QUESTION_LENGTH,
    answerChatQuestion
} from '../services/chat.service.js';

export const answerQuestion = async (req, res, next) => {
    const question = typeof req.body?.message === 'string'
        ? req.body.message.trim()
        : '';
    if (!question || question.length > MAX_QUESTION_LENGTH) {
        return res.status(400).json({
            success: false,
            message: `Message must be between 1 and ${MAX_QUESTION_LENGTH} characters.`
        });
    }

    try {
        const sessions = await ComparisonSession.find({})
            .sort({ analysedAt: -1 })
            .limit(5)
            .select(
                'analysedAt previousVersion newVersion previousCount newCount added deleted retained modified additionRate deletionRate findings zoneStats'
            )
            .lean();
        const context = createChatContext(sessions);
        const result = await answerChatQuestion(question, context);

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        if (Number.isInteger(error?.status) && error.status >= 400 && error.status < 600) {
            return res.status(error.status).json({
                success: false,
                message: error.message
            });
        }
        return next(error);
    }
};
