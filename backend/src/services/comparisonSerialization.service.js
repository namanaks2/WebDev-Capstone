const ZONE_COUNT_FIELDS = [
    'previousCount',
    'newCount',
    'additions',
    'deletions',
    'retained',
    'globalAdditions',
    'globalDeletions',
    'transferredIn',
    'transferredOut',
    'deletionRate',
    'additionRate',
    'referenceRate',
    'referenceAdditionRate',
    'referenceAreaCount'
];

const FINDING_TYPES = new Set([
    'high_addition',
    'high_deletion',
    'duplicate',
    'invalid_age',
    'age_group_mismatch'
]);

function finiteOrNull(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function paddedNumber(value) {
    return String(value + 1).padStart(4, '0');
}

export function zoneIdentity(index) {
    const number = paddedNumber(index);
    return {
        state_ut: '',
        zone_id: `ZONE-${number}`,
        zone_name: `Zone ${number}`
    };
}

export function zoneIdentityKey(zone) {
    return JSON.stringify([
        typeof zone?.state_ut === 'string' ? zone.state_ut : '',
        typeof zone?.zone_id === 'string' ? zone.zone_id : ''
    ]);
}

export function createZoneIdentityMap(zones = []) {
    return new Map(
        zones.map((zone, index) => [zoneIdentityKey(zone), zoneIdentity(index)])
    );
}

export function serializeZoneAggregate(zone, index = 0) {
    const identity = zoneIdentity(index);
    const serialized = {
        ...identity,
        flagged: typeof zone.flagged === 'boolean' ? zone.flagged : false
    };

    for (const field of ZONE_COUNT_FIELDS) {
        serialized[field] = finiteOrNull(zone[field]);
    }

    return serialized;
}

export function serializeZoneAggregates(zones = []) {
    return zones.map(serializeZoneAggregate);
}

function findingText(type, zoneName, observedValue, referenceValue) {
    if (type === 'high_addition' || type === 'high_deletion') {
        const change = type === 'high_addition' ? 'addition' : 'deletion';
        return {
            description: `${zoneName} has a potential ${change}-rate signal against the comparison reference.`,
            evidence: `Observed rate ${observedValue ?? 0}% compared with reference rate ${referenceValue ?? 0}%.`
        };
    }

    const descriptions = {
        duplicate: 'Repeated record identifiers require data-quality review.',
        invalid_age: 'Records contain ages outside the configured review range.',
        age_group_mismatch: 'Age-group labels do not match the recorded ages.'
    };
    const count = observedValue === null ? 0 : Math.max(0, Math.round(observedValue));

    return {
        description: descriptions[type] || 'An aggregate data-quality finding requires review.',
        evidence: `${count} affected records or identifiers; individual values are omitted.`
    };
}

export function serializeFinding(finding, zoneAliases = new Map(), index = 0) {
    const type = FINDING_TYPES.has(finding.anomalyType) ? finding.anomalyType : 'other';
    const isZoneFinding = type === 'high_addition' || type === 'high_deletion';
    const identity = isZoneFinding
        ? zoneAliases.get(zoneIdentityKey(finding)) || zoneIdentity(index)
        : { state_ut: '', zone_id: '', zone_name: 'Aggregate summary' };
    const observedValue = finiteOrNull(finding.observedValue);
    const referenceValue = finiteOrNull(finding.referenceValue);
    const text = findingText(type, identity.zone_name, observedValue, referenceValue);
    const timestamp = typeof finding.createdAt === 'string'
        ? new Date(finding.createdAt)
        : null;

    return {
        id: `FND-${paddedNumber(index)}`,
        anomalyType: type,
        ...identity,
        observedValue,
        referenceValue,
        threshold: finiteOrNull(finding.threshold),
        confidence: finiteOrNull(finding.confidence),
        score_source: finding.score_source === 'rule_baseline'
            ? 'rule_baseline'
            : 'aggregate_review',
        status: finding.status === 'needs_review' ? 'needs_review' : 'informational',
        ...text,
        rationale: 'Aggregate review signals require human review and are not proof of wrongdoing.',
        createdAt: timestamp && Number.isFinite(timestamp.getTime())
            ? timestamp.toISOString()
            : null
    };
}

export function serializeFindings(findings = [], zones = []) {
    const zoneAliases = createZoneIdentityMap(zones);
    return findings.map((finding, index) => serializeFinding(finding, zoneAliases, index));
}

export function serializeVersionLabel(version, kind = 'previous') {
    const match = typeof version === 'string'
        ? /^v(\d{1,4}(?:\.\d{1,4}){0,3})$/i.exec(version.trim())
        : null;

    if (match) {
        return `v${match[1]}`;
    }

    return kind === 'current' ? 'Current roll' : 'Previous roll';
}
