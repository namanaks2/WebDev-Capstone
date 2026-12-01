import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    serializeFindings,
    serializeZoneAggregates
} from '../src/services/comparisonSerialization.service.js';
import {
    serializeMlReview
} from '../src/services/mlReview.service.js';
import { sanitizeStoredComparisonSession } from '../src/services/comparisonPrivacyMigration.service.js';
import {
    serializeComparisonSession
} from '../src/controllers/roll.controller.js';

const marker = 'SYNTHETIC_PERSON_NAME_ADDRESS_MARKER@example.test';

function legacySession() {
    const zones = [
        {
            state_ut: marker,
            zone_id: marker,
            zone_name: marker,
            previousCount: 20,
            newCount: 25,
            additions: 5,
            deletions: 0,
            retained: 20,
            additionRate: 25,
            deletionRate: 0
        },
        {
            state_ut: 'Other synthetic label',
            zone_id: 'Other synthetic label',
            zone_name: 'Other synthetic label',
            previousCount: 20,
            newCount: 20,
            additions: 0,
            deletions: 0,
            retained: 20,
            additionRate: 0,
            deletionRate: 0
        }
    ];
    const finding = {
        id: marker,
        anomalyType: 'high_addition',
        state_ut: marker,
        zone_id: marker,
        zone_name: marker,
        observedValue: 25,
        referenceValue: 0,
        threshold: 15,
        confidence: 70,
        score_source: 'rule_baseline',
        status: 'needs_review',
        description: marker,
        evidence: marker,
        rationale: marker,
        createdAt: '2026-01-02T03:04:05.000Z'
    };

    return {
        sessionId: 'legacy-session',
        analysedAt: '2026-01-02T03:04:05.000Z',
        previousVersion: marker,
        newVersion: marker,
        previousCount: 40,
        newCount: 45,
        added: 5,
        deleted: 0,
        retained: 40,
        modified: 2,
        deletionRate: 0,
        additionRate: 12.5,
        zoneStats: zones,
        findings: [finding],
        aiReview: {
            status: 'completed',
            model: marker,
            method: marker,
            zone_count: 2,
            anomalies: [{
                state_ut: marker,
                zone_id: marker,
                zone_name: marker,
                metric: 'additionRate',
                observed_rate: 25,
                median_rate: 0,
                difference: 25,
                method: 'modified_z_score',
                explanation: marker
            }],
            notice: marker,
            reviewedAt: '2026-01-02T03:04:05.000Z'
        },
        notice: 'Aggregate results only.'
    };
}

test('zone and finding serializers replace untrusted labels and text with controlled aggregate output', () => {
    const session = legacySession();
    const safeZones = serializeZoneAggregates(session.zoneStats);
    const safeFindings = serializeFindings(session.findings, session.zoneStats);
    const safeReview = serializeMlReview(session.aiReview, session.zoneStats);
    const serialized = JSON.stringify({ safeZones, safeFindings, safeReview });

    assert.deepEqual(safeZones.map(zone => zone.zone_name), ['Zone 0001', 'Zone 0002']);
    assert.deepEqual(safeZones.map(zone => zone.zone_id), ['ZONE-0001', 'ZONE-0002']);
    assert.equal(safeFindings[0].zone_id, 'ZONE-0001');
    assert.equal(safeFindings[0].description.includes(marker), false);
    assert.equal(safeReview.anomalies[0].zone_id, 'ZONE-0001');
    assert.equal(safeReview.anomalies[0].explanation.includes(marker), false);
    assert.equal(serialized.includes(marker), false);
    assert.equal(serialized.includes('Other synthetic label'), false);
});

test('legacy session API output and migration remove embedded personal-information markers', () => {
    const session = legacySession();
    const migrated = sanitizeStoredComparisonSession(session);
    const apiResponse = serializeComparisonSession(session);
    const serialized = JSON.stringify({ migrated, apiResponse });

    assert.equal(migrated.previousVersion, 'Previous roll');
    assert.equal(migrated.newVersion, 'Current roll');
    assert.equal(apiResponse.zoneStats[0].zone_name, 'Zone 0001');
    assert.equal(apiResponse.findings[0].zone_name, 'Zone 0001');
    assert.equal(serialized.includes(marker), false);
    assert.equal(serialized.includes('Other synthetic label'), false);
});
