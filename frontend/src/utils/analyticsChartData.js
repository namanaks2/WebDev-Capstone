export const COMPARISON_METRICS = [
    { key: 'added', label: 'Added', color: '#356C9B' },
    { key: 'deleted', label: 'Deleted', color: '#9A4A4A' },
    { key: 'retained', label: 'Retained', color: '#687B8B' },
    { key: 'modified', label: 'Modified', color: '#A4772E' }
];

export const ZONE_METRICS = [
    { key: 'additions', label: 'Added', color: '#356C9B' },
    { key: 'deletions', label: 'Deleted', color: '#9A4A4A' },
    { key: 'retained', label: 'Retained', color: '#687B8B' }
];

function countOrNull(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? value
        : null;
}

function largestValue(rows, metrics) {
    return rows.reduce((largest, row) => metrics.reduce(
        (current, metric) => Math.max(current, row[metric.key] ?? 0),
        largest
    ), 0);
}

export function buildComparisonChartData(history = [], limit = 8) {
    const source = Array.isArray(history) ? history : [];
    const sessions = source.slice(-limit).map(session => ({
        sessionId: session.sessionId,
        analysedAt: session.analysedAt,
        previousVersion: session.previousVersion,
        newVersion: session.newVersion,
        ...Object.fromEntries(
            COMPARISON_METRICS.map(metric => [metric.key, countOrNull(session[metric.key])])
        )
    }));

    return {
        sessions,
        maxValue: largestValue(sessions, COMPARISON_METRICS)
    };
}

export function buildZoneChartData(zones = [], limit = 10) {
    const source = Array.isArray(zones) ? zones : [];
    const rows = source.map((zone, index) => ({
        key: `zone-${index + 1}`,
        label: `Zone ${String(index + 1).padStart(4, '0')}`,
        additions: countOrNull(zone.additions),
        deletions: countOrNull(zone.deletions),
        retained: countOrNull(zone.retained)
    }));
    const visibleZones = rows
        .sort((left, right) =>
            ((right.additions ?? 0) + (right.deletions ?? 0))
            - ((left.additions ?? 0) + (left.deletions ?? 0))
        )
        .slice(0, limit);

    return {
        zones: visibleZones,
        maxValue: largestValue(visibleZones, ZONE_METRICS)
    };
}
