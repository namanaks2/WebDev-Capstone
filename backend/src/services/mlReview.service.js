import {
    createZoneIdentityMap,
    serializeZoneAggregates,
    zoneIdentity,
    zoneIdentityKey
} from './comparisonSerialization.service.js';

const ALLOWED_STATUSES = new Set(['completed', 'insufficient_data']);
const ALLOWED_FINDING_METHODS = new Set([
    'modified_z_score',
    'iqr_fence',
    'zero_dispersion'
]);
const SERVICE_TIMEOUT_MS = 10_000;

export class MlServiceError extends Error {
    constructor(status, message) {
        super(message);
        this.name = 'MlServiceError';
        this.status = status;
    }
}

function finiteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
}

export function sanitizeMlReview(result, zoneStats) {
    if (!result
        || !ALLOWED_STATUSES.has(result.status)
        || result.model !== 'unsupervised_aggregate_statistics'
        || result.method !== 'median_mad_iqr'
        || !Number.isInteger(result.zone_count)
        || result.zone_count < 0
        || result.zone_count !== zoneStats.length
        || !Array.isArray(result.anomalies)
        || result.anomalies.length > 2000) {
        throw new MlServiceError(502, 'The ML service returned an invalid review response.');
    }

    const zonesByKey = new Map(
        zoneStats.map(zone => [`${zone.state_ut}\u0000${zone.zone_id}`, zone])
    );
    const seen = new Set();
    const anomalies = [];
    for (const item of result.anomalies) {
        const key = `${item?.state_ut}\u0000${item?.zone_id}`;
        const zone = zonesByKey.get(key);
        const expectedRate = item?.metric === 'additionRate'
            ? zone?.additionRate
            : item?.metric === 'deletionRate' ? zone?.deletionRate : undefined;
        const findingKey = `${key}\u0000${item?.metric}`;

        if (!zone
            || !['additionRate', 'deletionRate'].includes(item.metric)
            || !ALLOWED_FINDING_METHODS.has(item.method)
            || seen.has(findingKey)
            || !finiteNumber(item.observed_rate)
            || !finiteNumber(item.median_rate)
            || !finiteNumber(item.difference)
            || Math.abs(item.observed_rate - expectedRate) > 0.000001
            || Math.abs(item.difference - (item.observed_rate - item.median_rate)) > 0.000001
            || item.observed_rate < 0
            || item.observed_rate > 100
            || item.median_rate < 0
            || item.median_rate > 100) {
            throw new MlServiceError(502, 'The ML service returned an invalid aggregate finding.');
        }

        seen.add(findingKey);
        const metricLabel = item.metric === 'additionRate' ? 'addition' : 'deletion';
        anomalies.push({
            state_ut: zone.state_ut,
            zone_id: zone.zone_id,
            zone_name: zone.zone_name,
            metric: item.metric,
            observed_rate: item.observed_rate,
            median_rate: item.median_rate,
            difference: item.difference,
            method: item.method,
            explanation: `${metricLabel} rate ${item.observed_rate.toFixed(2)}% versus a zone median of ${item.median_rate.toFixed(2)}%.`
        });
    }

    if (result.status === 'insufficient_data' && anomalies.length > 0) {
        throw new MlServiceError(502, 'The ML service returned findings with an insufficient-data status.');
    }

    return {
        status: result.status,
        model: result.model,
        method: result.method,
        zone_count: result.zone_count,
        anomalies,
        notice: result.status === 'insufficient_data'
            ? 'There are too few zones for a cross-zone statistical review.'
            : 'Statistical outliers are review signals, not proof of fraud or verified irregularities.',
        reviewedAt: new Date().toISOString()
    };
}

export function serializeMlReview(review, zoneStats = []) {
    if (!review) {
        return null;
    }

    const zoneAliases = createZoneIdentityMap(zoneStats);

    return {
        status: ALLOWED_STATUSES.has(review.status) ? review.status : 'insufficient_data',
        model: 'unsupervised_aggregate_statistics',
        method: 'median_mad_iqr',
        zone_count: Number.isInteger(review.zone_count) && review.zone_count >= 0
            ? review.zone_count
            : zoneStats.length,
        anomalies: (review.anomalies || []).map((anomaly, index) => {
            const identity = zoneAliases.get(zoneIdentityKey(anomaly)) || zoneIdentity(index);
            const observedRate = finiteNumber(anomaly.observed_rate) ? anomaly.observed_rate : 0;
            const medianRate = finiteNumber(anomaly.median_rate) ? anomaly.median_rate : 0;
            const difference = finiteNumber(anomaly.difference) ? anomaly.difference : 0;
            const metric = anomaly.metric === 'additionRate' ? 'additionRate' : 'deletionRate';
            const metricLabel = metric === 'additionRate' ? 'addition' : 'deletion';

            return {
                ...identity,
                metric,
                observed_rate: observedRate,
                median_rate: medianRate,
                difference,
                method: ALLOWED_FINDING_METHODS.has(anomaly.method) ? anomaly.method : 'iqr_fence',
                explanation: `${metricLabel} rate ${observedRate.toFixed(2)}% versus a zone median of ${medianRate.toFixed(2)}%.`
            };
        }),
        notice: review.status === 'insufficient_data'
            ? 'There are too few zones for a cross-zone statistical review.'
            : 'Statistical outliers are review signals, not proof of fraud or verified irregularities.',
        reviewedAt: typeof review.reviewedAt === 'string'
            && Number.isFinite(new Date(review.reviewedAt).getTime())
            ? new Date(review.reviewedAt).toISOString()
            : null
    };
}

export async function requestMlReview(sessionId, zoneStats) {
    const serviceUrl = process.env.ML_SERVICE_URL?.trim().replace(/\/+$/, '');
    const serviceToken = process.env.ML_SERVICE_TOKEN?.trim();
    if (!serviceUrl || !serviceToken) {
        throw new MlServiceError(503, 'AI review is unavailable because the ML service is not configured.');
    }

    const safeZones = serializeZoneAggregates(zoneStats);
    const aggregateZones = safeZones.map(zone => ({
        state_ut: zone.state_ut,
        zone_id: zone.zone_id,
        zone_name: zone.zone_name,
        previousCount: zone.previousCount,
        newCount: zone.newCount,
        additions: zone.additions,
        deletions: zone.deletions,
        retained: zone.retained,
        additionRate: zone.additionRate,
        deletionRate: zone.deletionRate
    }));

    let response;
    try {
        response = await fetch(`${serviceUrl}/v1/review`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-ML-Service-Token': serviceToken
            },
            body: JSON.stringify({ sessionId, zoneStats: aggregateZones }),
            signal: AbortSignal.timeout(SERVICE_TIMEOUT_MS)
        });
    } catch (error) {
        if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
            throw new MlServiceError(504, 'AI review timed out; the CSV comparison remains available.');
        }
        throw new MlServiceError(503, 'AI review is unavailable; the CSV comparison remains available.');
    }

    if (!response.ok) {
        throw new MlServiceError(503, 'AI review is unavailable; the CSV comparison remains available.');
    }

    let result;
    try {
        result = await response.json();
    } catch {
        throw new MlServiceError(502, 'The ML service returned an invalid response.');
    }

    return sanitizeMlReview(result, safeZones);
}
