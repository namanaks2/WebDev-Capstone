import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    serializeComparisonSession,
    serializeComparisonSessionSummary
} from '../src/controllers/roll.controller.js';

const storedSession = {
    sessionId: 'session-1',
    analysedAt: '2026-01-02T03:04:05.000Z',
    previousVersion: 'v1',
    newVersion: 'v2',
    previousCount: 12,
    newCount: 13,
    added: 2,
    deleted: 1,
    retained: 11,
    modified: 3,
    deletionRate: 8.33,
    additionRate: 16.67,
    zoneStats: [{
        state_ut: 'Test State',
        zone_id: 'Z-1',
        additions: 2,
        record_id: 'must-not-be-returned'
    }],
    findings: [{
        id: 'FND-0001',
        status: 'needs_review',
        description: 'Review signal.',
        voter_name: 'must-not-be-returned'
    }],
    current_records_fingerprint: 'must-not-be-returned',
    previousRecords: [{ record_id: 'must-not-be-returned' }],
    notice: 'Review rule-baseline signals carefully.'
};

test('comparison history summary exposes only stored metadata and aggregate counts', () => {
    const summary = serializeComparisonSessionSummary(storedSession);

    assert.deepEqual(summary, {
        sessionId: 'session-1',
        analysedAt: '2026-01-02T03:04:05.000Z',
        previousVersion: 'v1',
        newVersion: 'v2',
        previousCount: 12,
        newCount: 13,
        added: 2,
        deleted: 1,
        retained: 11,
        modified: 3,
        deletionRate: 8.33,
        additionRate: 16.67,
        findingCount: 1,
        needsReviewCount: 1
    });
});

test('saved comparison response omits fingerprints and electoral records', () => {
    const response = serializeComparisonSession(storedSession);
    const serialized = JSON.stringify(response);

    assert.equal(response.sessionId, 'session-1');
    assert.equal(response.zoneStats[0].additions, 2);
    assert.equal(response.zoneStats[0].zone_id, 'ZONE-0001');
    assert.equal('record_id' in response.zoneStats[0], false);
    assert.equal(response.findings[0].description, 'An aggregate data-quality finding requires review.');
    assert.equal('voter_name' in response.findings[0], false);
    assert.equal(response.model_status.geographic_intelligence.status, 'not_connected');
    assert.equal(response.model_status.duplicate_detection.status, 'not_connected');
    assert.equal('current_records_fingerprint' in response, false);
    assert.equal(serialized.includes('must-not-be-returned'), false);
});
