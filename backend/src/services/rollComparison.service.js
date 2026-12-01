import { TextDecoder } from 'node:util';
import { parse } from 'csv-parse/sync';
import {
    serializeFindings,
    serializeVersionLabel,
    serializeZoneAggregates,
    zoneIdentity
} from './comparisonSerialization.service.js';

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export const ROLL_COLUMNS = [
    'record_id',
    'state_ut',
    'district_id',
    'district_name',
    'assembly_constituency_id',
    'assembly_constituency_name',
    'zone_id',
    'zone_name',
    'polling_station_id',
    'age',
    'age_group',
    'gender',
    'registration_year',
    'record_status',
    'revision_date',
    'source_version',
    'address_code',
    'duplicate_test_group',
    'is_planted_anomaly'
];

const LEGACY_ROLL_COLUMNS = [
    'record_id',
    'zone_id',
    'polling_station_id',
    'address_code',
    'full_name',
    'guardian_name',
    'address_text',
    'age',
    'gender',
    'registration_year',
    'record_status',
    'revision_date',
    'source_version'
];

const EVALUATION_ONLY_COLUMNS = new Set([
    'duplicate_test_group',
    'is_planted_anomaly'
]);

const MODIFIED_FIELDS = [
    'state_ut',
    'district_id',
    'district_name',
    'assembly_constituency_id',
    'assembly_constituency_name',
    'zone_id',
    'zone_name',
    'polling_station_id',
    'age',
    'age_group',
    'gender',
    'registration_year',
    'record_status',
    'address_code'
];

export const MODEL_STATUS = {
    geographic_intelligence: {
        name: 'geographic_intelligence',
        status: 'not_connected',
        reason: 'No verified geographic boundary source or geographic-intelligence model is connected.',
        artifact_present: false
    },
    duplicate_detection: {
        name: 'duplicate_detection',
        status: 'not_connected',
        reason: 'No duplicate-detection model is connected.',
        artifact_present: false
    }
};

function normalizeHeader(value) {
    return String(value ?? '').replace(/\uFEFF/g, '').trim();
}

function isLegacyHeader(headers) {
    const normalized = headers.map(normalizeHeader);
    return normalized.length === LEGACY_ROLL_COLUMNS.length
        && new Set(normalized).size === normalized.length
        && LEGACY_ROLL_COLUMNS.every(column => normalized.includes(column));
}

function describeHeaderErrors(headers) {
    const normalized = headers.map(normalizeHeader);
    const missing = ROLL_COLUMNS.filter(column => !normalized.includes(column));
    const unexpected = normalized.filter(column => column && !ROLL_COLUMNS.includes(column));
    const blankPositions = normalized
        .map((column, index) => column ? null : String(index + 1))
        .filter(position => position !== null);
    const duplicates = [...new Set(
        normalized.filter((column, index) => normalized.indexOf(column) !== index)
    )].sort();

    const messages = [];
    if (blankPositions.length) {
        messages.push(`Blank column names at position(s): ${blankPositions.join(', ')}.`);
    }
    if (missing.length) {
        messages.push(`Missing required columns: ${missing.join(', ')}.`);
    }
    if (unexpected.length) {
        messages.push(`Unexpected columns: ${unexpected.join(', ')}.`);
    }
    if (duplicates.length) {
        messages.push(`Duplicate columns: ${duplicates.join(', ')}.`);
    }
    return messages;
}

function addRowErrors(errors, messages) {
    errors.push(...messages);
    if (errors.length >= 20) {
        errors.push('Further CSV validation errors were omitted.');
        return true;
    }
    return false;
}

export function parseRollCsv(content) {
    if (!content || content.length === 0) {
        return { records: [], errors: ['The CSV file is empty.'] };
    }

    let text;
    try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(content);
    } catch {
        return { records: [], errors: ['The CSV file must use UTF-8 encoding.'] };
    }

    if (!text.trim()) {
        return { records: [], errors: ['The CSV file is empty.'] };
    }

    let rows;
    try {
        rows = parse(text, {
            bom: true,
            relax_column_count: true
        });
    } catch {
        return { records: [], errors: ['The CSV file contains malformed CSV data.'] };
    }

    if (!rows.length) {
        return { records: [], errors: ['The CSV file is empty.'] };
    }

    const headers = rows[0];
    if (headers.length === 1 && (headers[0].includes(';') || headers[0].includes('\t'))) {
        const delimiter = headers[0].includes(';') ? 'semicolon' : 'tab';
        return {
            records: [],
            errors: [`Only comma-delimited CSV files are accepted; detected ${delimiter} separators.`]
        };
    }

    const normalizedHeaders = headers.map(normalizeHeader);
    if (!isLegacyHeader(headers)) {
        const headerErrors = describeHeaderErrors(headers);
        if (headerErrors.length) {
            return {
                records: [],
                errors: [
                    `The CSV header must match the canonical 19-column schema. ${headerErrors.join(' ')}`
                ]
            };
        }
    }

    if (rows.length === 1) {
        return { records: [], errors: ['The CSV contains a header row but no data rows.'] };
    }

    const errors = [];
    const records = [];
    const seenIds = new Set();

    for (let index = 1; index < rows.length; index += 1) {
        const row = rows[index];
        const rowNumber = index + 1;
        if (!row.length || row.every(value => !String(value).trim())) {
            continue;
        }

        if (row.length !== headers.length) {
            if (addRowErrors(errors, [
                `Row ${rowNumber} has ${row.length} fields; expected ${headers.length}.`
            ])) {
                break;
            }
            continue;
        }

        const rowByName = new Map(
            normalizedHeaders.map((header, columnIndex) => [header, row[columnIndex]])
        );
        const record = Object.fromEntries(
            ROLL_COLUMNS.map(column => [column, rowByName.get(column) ?? ''])
        );
        const recordId = record.record_id.trim();
        const rowErrors = [];

        if (!recordId) {
            rowErrors.push(`Row ${rowNumber} is missing record_id.`);
        } else if (seenIds.has(recordId)) {
            rowErrors.push(`Duplicate record_id found on row ${rowNumber}.`);
        }

        seenIds.add(recordId);
        records.push(record);
        if (rowErrors.length && addRowErrors(errors, rowErrors)) {
            break;
        }
    }

    if (!records.length) {
        errors.push('The CSV file contains no data rows.');
    }

    return { records, errors };
}

function value(record, key) {
    const fieldValue = record[key];
    return fieldValue == null ? '' : String(fieldValue).trim();
}

function pythonRound(number, precision) {
    const factor = 10 ** precision;
    const scaled = number * factor;
    const lower = Math.floor(scaled);
    const fraction = scaled - lower;
    const tolerance = Number.EPSILON * Math.max(1, Math.abs(scaled)) * 4;

    if (Math.abs(fraction - 0.5) <= tolerance) {
        return (lower % 2 === 0 ? lower : lower + 1) / factor;
    }
    return Math.round(scaled) / factor;
}

function rate(count, denominator) {
    return denominator ? pythonRound((count / denominator) * 100, 2) : 0;
}

function fixed(number, precision) {
    return pythonRound(number, precision).toFixed(precision);
}

function confidence(observedRate, referenceRate, previousCount) {
    if (referenceRate <= 0 || previousCount < 10) {
        return 70;
    }
    const ratio = observedRate / referenceRate;
    return pythonRound(Math.min(99, 60 + ratio * 10 + Math.log(previousCount) * 2), 1);
}

function ruleFinding(
    identifier,
    anomalyType,
    zone,
    observedRate,
    referenceRate,
    threshold,
    changeCount,
    changeLabel
) {
    const name = zone.zone_name;
    const ratio = referenceRate ? observedRate / referenceRate : null;

    return {
        id: identifier,
        anomalyType,
        state_ut: '',
        zone_id: zone.zone_id,
        zone_name: name,
        observedValue: observedRate,
        referenceValue: referenceRate,
        threshold: threshold * 100,
        confidence: confidence(observedRate, referenceRate, zone.previousCount),
        model_score: null,
        score_source: 'rule_baseline',
        status: 'needs_review',
        description: `${name} has a potential ${changeLabel}-rate signal against the comparison reference.`,
        evidence: `${changeCount} aggregate ${changeLabel} changes among ${zone.previousCount} previous records; reference rate ${fixed(referenceRate, 2)}%${ratio !== null ? ` (${fixed(ratio, 2)}x).` : '.'}`,
        rationale: `Rule-baseline review criteria: rate >= ${threshold * 100}%, at least 10 changes, and at least 2x the comparison reference rate.`,
        explanations: [],
        nextSteps: ['Review source records and applicable revision documentation.'],
        reviewNotes: [],
        createdAt: new Date().toISOString()
    };
}

function hasSignal(observedRate, referenceRate, count, threshold) {
    return observedRate >= threshold
        && count >= 10
        && referenceRate > 0
        && observedRate / referenceRate >= 2;
}

function countIds(records) {
    const counts = new Map();
    for (const record of records) {
        const recordId = value(record, 'record_id');
        if (recordId) {
            counts.set(recordId, (counts.get(recordId) || 0) + 1);
        }
    }
    return counts;
}

function genericFinding(identifier, anomalyType, count, description, evidence) {
    return {
        id: identifier,
        anomalyType,
        state_ut: 'Multiple',
        zone_id: 'Multiple',
        zone_name: 'Multiple',
        observedValue: count,
        referenceValue: 0,
        threshold: 0,
        confidence: 97,
        model_score: null,
        score_source: 'rule_baseline',
        status: 'needs_review',
        description,
        evidence,
        rationale: 'This deterministic data-quality check is not a trained model prediction.',
        explanations: [],
        nextSteps: ['Review the affected source records.'],
        reviewNotes: [],
        createdAt: new Date().toISOString()
    };
}

function numberOrNull(fieldValue) {
    if (fieldValue == null || String(fieldValue).trim() === '') {
        return null;
    }
    const text = String(fieldValue).trim();
    if (/^[+-]?(?:inf(?:inity)?|nan)$/i.test(text)) {
        if (/nan/i.test(text)) {
            return Number.NaN;
        }
        return text.startsWith('-') ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
    }
    if (!/^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:e[+-]?\d+)?$/i.test(text)) {
        return null;
    }
    const number = Number(text);
    return Number.isNaN(number) ? null : number;
}

function ageGroup(age) {
    if (age < 18) return 'Under 18';
    if (age <= 19) return '18-19';
    if (age <= 29) return '20-29';
    if (age <= 44) return '30-44';
    if (age <= 59) return '45-59';
    if (age <= 74) return '60-74';
    return '75+';
}

function version(records, fallback) {
    for (const record of records) {
        const sourceVersion = value(record, 'source_version');
        if (sourceVersion) {
            const safeVersion = serializeVersionLabel(sourceVersion, fallback === 'Current roll' ? 'current' : 'previous');
            if (safeVersion !== (fallback === 'Current roll' ? 'Current roll' : 'Previous roll')) {
                return safeVersion;
            }
        }
    }
    return fallback;
}

export function compareRolls(previousRecords, currentRecords) {
    const safePrevious = previousRecords.map(record =>
        Object.fromEntries(Object.entries(record).filter(([key]) => !EVALUATION_ONLY_COLUMNS.has(key)))
    );
    const safeCurrent = currentRecords.map(record =>
        Object.fromEntries(Object.entries(record).filter(([key]) => !EVALUATION_ONLY_COLUMNS.has(key)))
    );
    const previousById = new Map(safePrevious.map(record => [value(record, 'record_id'), record]));
    const currentById = new Map(safeCurrent.map(record => [value(record, 'record_id'), record]));
    const previousIds = new Set(previousById.keys());
    const currentIds = new Set(currentById.keys());
    const addedIds = new Set([...currentIds].filter(id => !previousIds.has(id)));
    const deletedIds = new Set([...previousIds].filter(id => !currentIds.has(id)));
    const retainedIds = new Set([...previousIds].filter(id => currentIds.has(id)));

    let modified = 0;
    for (const recordId of retainedIds) {
        if (MODIFIED_FIELDS.some(field =>
            value(previousById.get(recordId), field) !== value(currentById.get(recordId), field)
        )) {
            modified += 1;
        }
    }

    const previousZones = new Map();
    const currentZones = new Map();
    const zoneKey = (state, zone) => JSON.stringify([state, zone]);

    for (const [records, grouped] of [
        [safePrevious, previousZones],
        [safeCurrent, currentZones]
    ]) {
        for (const record of records) {
            const state = value(record, 'state_ut');
            const zoneId = value(record, 'zone_id');
            const key = zoneKey(state, zoneId);
            if (!grouped.has(key)) {
                grouped.set(key, new Set());
            }
            const recordId = value(record, 'record_id');
            if (recordId) {
                grouped.get(key).add(recordId);
            }
        }
    }

    const allZoneKeys = [...new Set([...previousZones.keys(), ...currentZones.keys()])];
    allZoneKeys.sort((left, right) => {
        const [leftState, leftZone] = JSON.parse(left);
        const [rightState, rightZone] = JSON.parse(right);
        if (leftState !== rightState) {
            return leftState < rightState ? -1 : 1;
        }
        if (leftZone !== rightZone) {
            return leftZone < rightZone ? -1 : 1;
        }
        return 0;
    });

    const internalZones = allZoneKeys.map((key, index) => {
        const previousZoneIds = previousZones.get(key) || new Set();
        const currentZoneIds = currentZones.get(key) || new Set();
        const zoneAdded = new Set([...currentZoneIds].filter(id => !previousZoneIds.has(id)));
        const zoneDeleted = new Set([...previousZoneIds].filter(id => !currentZoneIds.has(id)));
        const zoneRetained = new Set([...previousZoneIds].filter(id => currentZoneIds.has(id)));
        const globalAdditions = [...currentZoneIds].filter(id => addedIds.has(id)).length;
        const globalDeletions = [...previousZoneIds].filter(id => deletedIds.has(id)).length;
        const [sourceState, sourceZoneId] = JSON.parse(key);

        return {
            ...zoneIdentity(index),
            sourceState,
            sourceZoneId,
            previousCount: previousZoneIds.size,
            newCount: currentZoneIds.size,
            additions: zoneAdded.size,
            deletions: zoneDeleted.size,
            retained: zoneRetained.size,
            globalAdditions,
            globalDeletions,
            transferredIn: zoneAdded.size - globalAdditions,
            transferredOut: zoneDeleted.size - globalDeletions,
            deletionRate: rate(zoneDeleted.size, previousZoneIds.size),
            additionRate: rate(zoneAdded.size, previousZoneIds.size),
            referenceRate: 0,
            referenceAdditionRate: 0,
            referenceAreaCount: 0,
            flagged: false
        };
    });

    for (const zone of internalZones) {
        const others = internalZones.filter(other =>
            other.sourceState === zone.sourceState && other.sourceZoneId !== zone.sourceZoneId
        );
        const referencePrevious = others.reduce((sum, other) => sum + other.previousCount, 0);
        zone.referenceRate = rate(
            others.reduce((sum, other) => sum + other.deletions, 0),
            referencePrevious
        );
        zone.referenceAdditionRate = rate(
            others.reduce((sum, other) => sum + other.additions, 0),
            referencePrevious
        );
        zone.referenceAreaCount = others.length;
        zone.flagged = hasSignal(
            zone.deletionRate,
            zone.referenceRate,
            zone.deletions,
            8
        ) || hasSignal(
            zone.additionRate,
            zone.referenceAdditionRate,
            zone.additions,
            15
        );
    }

    const zones = internalZones.map(({ sourceState, sourceZoneId, ...zone }) => zone);
    const findings = [];
    for (const zone of zones) {
        if (hasSignal(zone.deletionRate, zone.referenceRate, zone.deletions, 8)) {
            findings.push(ruleFinding(
                `FND-${String(findings.length + 1).padStart(4, '0')}`,
                'high_deletion',
                zone,
                zone.deletionRate,
                zone.referenceRate,
                0.08,
                zone.deletions,
                'deletion'
            ));
        }
        if (hasSignal(
            zone.additionRate,
            zone.referenceAdditionRate,
            zone.additions,
            15
        )) {
            findings.push(ruleFinding(
                `FND-${String(findings.length + 1).padStart(4, '0')}`,
                'high_addition',
                zone,
                zone.additionRate,
                zone.referenceAdditionRate,
                0.15,
                zone.additions,
                'addition'
            ));
        }
    }

    const duplicateIds = [...countIds(safeCurrent).entries()]
        .filter(([, count]) => count > 1)
        .map(([recordId]) => recordId);
    if (duplicateIds.length) {
        findings.push(genericFinding(
            `FND-${String(findings.length + 1).padStart(4, '0')}`,
            'duplicate',
            duplicateIds.length,
            'Repeated record_id values require data-quality review.',
            `${duplicateIds.length} repeated record identifiers require review; individual identifiers are omitted.`
        ));
    }

    const invalidAges = safeCurrent.filter(record => {
        const age = numberOrNull(record.age);
        return age !== null && !(18 <= age && age <= 110);
    });
    if (invalidAges.length) {
        findings.push(genericFinding(
            `FND-${String(findings.length + 1).padStart(4, '0')}`,
            'invalid_age',
            invalidAges.length,
            'Records contain ages outside the configured review range.',
            `${invalidAges.length} records contain ages outside the configured review range; individual values are omitted.`
        ));
    }

    const mismatchedAges = safeCurrent.filter(record => {
        const age = numberOrNull(record.age);
        return age !== null
            && value(record, 'age_group')
            && value(record, 'age_group') !== ageGroup(age);
    });
    if (mismatchedAges.length) {
        findings.push(genericFinding(
            `FND-${String(findings.length + 1).padStart(4, '0')}`,
            'age_group_mismatch',
            mismatchedAges.length,
            'Age-group labels do not match the recorded ages.',
            `${mismatchedAges.length} records have age-group labels inconsistent with age; individual values are omitted.`
        ));
    }

    return {
        previousCount: previousIds.size,
        newCount: currentIds.size,
        added: addedIds.size,
        deleted: deletedIds.size,
        retained: retainedIds.size,
        modified,
        deletionRate: rate(deletedIds.size, previousIds.size),
        additionRate: rate(addedIds.size, previousIds.size),
        zoneStats: zones,
        findings,
        analysedAt: new Date().toISOString(),
        previousVersion: version(previousRecords, 'Previous roll'),
        newVersion: version(currentRecords, 'Current roll'),
        model_status: MODEL_STATUS,
        validation_errors: [],
        notice: 'Rule-baseline findings are aggregate review signals, not proof of fraud. Zone labels are anonymous within this comparison. No trained model predictions are available.'
    };
}

export function createSessionDocument(sessionId, result) {
    return {
        sessionId,
        analysedAt: result.analysedAt,
        previousVersion: serializeVersionLabel(result.previousVersion, 'previous'),
        newVersion: serializeVersionLabel(result.newVersion, 'current'),
        previousCount: result.previousCount,
        newCount: result.newCount,
        added: result.added,
        deleted: result.deleted,
        retained: result.retained,
        modified: result.modified,
        deletionRate: result.deletionRate,
        additionRate: result.additionRate,
        zoneStats: serializeZoneAggregates(result.zoneStats),
        findings: serializeFindings(result.findings, result.zoneStats),
        notice: result.notice
    };
}
