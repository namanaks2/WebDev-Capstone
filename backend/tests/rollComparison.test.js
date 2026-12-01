import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    compareRolls,
    createSessionDocument,
    parseRollCsv,
    ROLL_COLUMNS
} from '../src/services/rollComparison.service.js';

const legacyColumns = [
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

function csvBuffer(headers, rows, prefix = '') {
    return Buffer.from(
        `${prefix}${headers.join(',')}\r\n${rows.map(row => row.join(',')).join('\r\n')}`,
        'utf8'
    );
}

function rollRecord(recordId, values = {}) {
    return {
        ...Object.fromEntries(ROLL_COLUMNS.map(column => [column, ''])),
        record_id: recordId,
        state_ut: 'Test State',
        district_id: 'D-1',
        district_name: 'Test District',
        assembly_constituency_id: 'AC-1',
        assembly_constituency_name: 'Test Constituency',
        zone_id: 'Z-1',
        zone_name: 'Test Zone',
        polling_station_id: 'PS-1',
        age: '30',
        age_group: '30-44',
        gender: 'Other',
        registration_year: '2020',
        record_status: 'Active',
        revision_date: '2025-01-01',
        source_version: 'v1',
        address_code: 'A-1',
        ...values
    };
}

test('parses canonical headers in reordered, BOM-prefixed, whitespace-padded form', () => {
    const headers = [...ROLL_COLUMNS].reverse();
    const record = rollRecord('CANONICAL-1');
    const row = headers.map(header => record[header]);
    const parsed = parseRollCsv(csvBuffer(headers.map(header => ` ${header} `), [row], '\uFEFF'));

    assert.deepEqual(parsed.errors, []);
    assert.deepEqual(Object.keys(parsed.records[0]), ROLL_COLUMNS);
    assert.equal(parsed.records[0].record_id, 'CANONICAL-1');
});

test('accepts the legacy 13-column schema and discards identity-text columns', () => {
    const row = [
        'LEGACY-1',
        'Z-1',
        'PS-1',
        'A-1',
        'Personal Name',
        'Guardian Name',
        'Address Text',
        '30',
        'Other',
        '2020',
        'Active',
        '2025-01-01',
        'v1'
    ];
    const parsed = parseRollCsv(csvBuffer(legacyColumns, [row]));

    assert.deepEqual(parsed.errors, []);
    assert.deepEqual(Object.keys(parsed.records[0]), ROLL_COLUMNS);
    assert.equal(parsed.records[0].record_id, 'LEGACY-1');
    assert.equal(parsed.records[0].state_ut, '');
    assert.equal('full_name' in parsed.records[0], false);
    assert.equal('guardian_name' in parsed.records[0], false);
    assert.equal('address_text' in parsed.records[0], false);
});

test('rejects invalid headers, empty record IDs, and duplicate IDs within one file', () => {
    const invalidHeader = parseRollCsv(csvBuffer(['record_id', 'other'], [['R-1', 'x']]));
    assert.match(invalidHeader.errors.join(' '), /canonical 19-column schema/);

    const validRow = rollRecord('DUP-1');
    const emptyIdRow = { ...validRow, record_id: '' };
    const rows = [emptyIdRow, validRow, validRow].map(record =>
        ROLL_COLUMNS.map(column => record[column])
    );
    const invalidRecords = parseRollCsv(csvBuffer(ROLL_COLUMNS, rows));

    assert.ok(invalidRecords.errors.some(error => /missing record_id/.test(error)));
    assert.ok(invalidRecords.errors.some(error => /Duplicate record_id/.test(error)));
    assert.equal(invalidRecords.errors.join(' ').includes('DUP-1'), false);
});

test('matches prototype count and modification behavior while ignoring evaluation-only fields', () => {
    const previous = [
        rollRecord('A-1', { source_version: 'previous' }),
        rollRecord('B-1', { zone_id: 'Z-2', source_version: 'previous' })
    ];
    const current = [
        rollRecord('A-1', {
            age: '31',
            duplicate_test_group: 'changed',
            is_planted_anomaly: '1',
            source_version: 'current'
        }),
        rollRecord('C-1', { zone_id: 'Z-2', source_version: 'current' })
    ];
    const result = compareRolls(previous, current);

    assert.equal(result.previousCount, 2);
    assert.equal(result.newCount, 2);
    assert.equal(result.added, 1);
    assert.equal(result.deleted, 1);
    assert.equal(result.retained, 1);
    assert.equal(result.modified, 1);
    assert.equal(result.previousVersion, 'Previous roll');
    assert.equal(result.newVersion, 'Current roll');
    assert.equal(result.model_status.geographic_intelligence.status, 'not_connected');
    assert.equal(result.model_status.duplicate_detection.status, 'not_connected');
});

test('matches prototype numeric parsing for unusual age values', () => {
    const previous = [rollRecord('AGE-1')];
    const nonNumeric = compareRolls(previous, [
        rollRecord('AGE-1', { age: '0x12' })
    ]);
    const notANumber = compareRolls(previous, [
        rollRecord('AGE-1', { age: 'NaN' })
    ]);

    assert.equal(nonNumeric.findings.some(item => item.anomalyType === 'invalid_age'), false);
    assert.equal(notANumber.findings.some(item => item.anomalyType === 'invalid_age'), true);
});

test('stores aggregate finding summaries without row-level age evidence or roll records', () => {
    const previous = [rollRecord('PRIVATE-RECORD-1')];
    const current = [rollRecord('PRIVATE-RECORD-1', { age: '17', age_group: 'Under 18' })];
    const result = compareRolls(previous, current);
    const session = createSessionDocument('session-id', result);
    const stored = JSON.stringify(session);

    assert.equal(result.findings[0].anomalyType, 'invalid_age');
    assert.match(result.findings[0].evidence, /individual values are omitted/);
    assert.match(session.findings[0].evidence, /individual values are omitted/);
    assert.equal(result.findings[0].evidence.includes('Example ages: 17'), false);
    assert.equal(stored.includes('"age":"17"'), false);
    assert.equal(stored.includes('PRIVATE-RECORD-1'), false);
    assert.equal('previousRecords' in session, false);
    assert.equal('currentRecords' in session, false);
    assert.equal('current_records_fingerprint' in session, false);
    assert.equal('model_status' in session, false);
});

test('zone labels and source version markers are absent from returned and persisted comparison aggregates', () => {
    const marker = 'SYNTHETIC_PERSON_NAME_EMAIL_MARKER@example.test';
    const previous = [rollRecord(marker, {
        state_ut: marker,
        zone_id: marker,
        zone_name: marker,
        source_version: marker
    })];
    const current = [rollRecord(marker, {
        state_ut: marker,
        zone_id: marker,
        zone_name: marker,
        source_version: marker
    })];

    const result = compareRolls(previous, current);
    const session = createSessionDocument('synthetic-session', result);
    const output = JSON.stringify({ result, session });

    assert.equal(result.previousCount, 1);
    assert.equal(result.newCount, 1);
    assert.equal(result.zoneStats[0].previousCount, 1);
    assert.equal(result.zoneStats[0].newCount, 1);
    assert.equal(result.zoneStats[0].zone_id, 'ZONE-0001');
    assert.equal(result.zoneStats[0].zone_name, 'Zone 0001');
    assert.equal(result.zoneStats[0].state_ut, '');
    assert.equal(result.previousVersion, 'Previous roll');
    assert.equal(result.newVersion, 'Current roll');
    assert.equal(output.includes(marker), false);
    assert.equal(output.includes('record_id'), false);
});
