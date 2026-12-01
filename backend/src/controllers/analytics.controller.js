import ComparisonSession from '../models/ComparisonSession.js';
import {
    serializeVersionLabel,
    serializeZoneAggregates
} from '../services/comparisonSerialization.service.js';

function sessionSummary(session) {
    return {
        sessionId: session.sessionId,
        analysedAt: session.analysedAt,
        previousVersion: serializeVersionLabel(session.previousVersion, 'previous'),
        newVersion: serializeVersionLabel(session.newVersion, 'current'),
        previousCount: session.previousCount,
        newCount: session.newCount,
        added: session.added,
        deleted: session.deleted,
        retained: session.retained,
        modified: session.modified,
        additionRate: session.additionRate,
        deletionRate: session.deletionRate,
        findingCount: session.findings?.length || 0
    };
}

export function createAnalyticsPayload(sessions, totalSessions) {
    const latest = sessions[0] || null;
    const categoryCounts = new Map();
    for (const finding of latest?.findings || []) {
        const category = finding.anomalyType || 'other';
        categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
    }

    return {
        success: true,
        totalSessions,
        hasTrend: totalSessions >= 2 && sessions.length >= 2,
        latest: latest ? sessionSummary(latest) : null,
        history: [...sessions].reverse().map(sessionSummary),
        latestZones: serializeZoneAggregates(latest?.zoneStats || []),
        latestFindingCategories: [...categoryCounts.entries()].map(([category, count]) => ({
            category,
            count
        }))
    };
}

export const getAnalytics = async (req, res, next) => {
    try {
        const [sessions, totalSessions] = await Promise.all([
            ComparisonSession.find({})
                .sort({ analysedAt: -1 })
                .limit(20)
                .select(
                    'sessionId analysedAt previousVersion newVersion previousCount newCount added deleted retained modified additionRate deletionRate zoneStats findings'
                )
                .lean(),
            ComparisonSession.countDocuments({})
        ]);
        return res.status(200).json(createAnalyticsPayload(sessions, totalSessions));
    } catch (error) {
        return next(error);
    }
};
