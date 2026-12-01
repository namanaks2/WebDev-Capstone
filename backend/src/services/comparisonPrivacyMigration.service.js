import {
    serializeFindings,
    serializeVersionLabel,
    serializeZoneAggregates
} from './comparisonSerialization.service.js';
import { serializeMlReview } from './mlReview.service.js';

export function sanitizeStoredComparisonSession(session) {
    const sourceZones = session.zoneStats || [];

    return {
        previousVersion: serializeVersionLabel(session.previousVersion, 'previous'),
        newVersion: serializeVersionLabel(session.newVersion, 'current'),
        zoneStats: serializeZoneAggregates(sourceZones),
        findings: serializeFindings(session.findings || [], sourceZones),
        aiReview: serializeMlReview(session.aiReview, sourceZones),
        notice: 'Saved aggregate comparison. Zone labels are anonymous within this session; findings are review signals only.'
    };
}
