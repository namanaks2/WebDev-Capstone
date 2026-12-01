import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    buildComparisonChartData,
    buildZoneChartData
} from '../src/utils/analyticsChartData.js';

test('comparison chart uses only returned sessions and their actual aggregate counts', () => {
    const data = buildComparisonChartData([
        {
            sessionId: 'session-1',
            analysedAt: '2026-01-01T00:00:00.000Z',
            previousVersion: 'Previous roll',
            newVersion: 'Current roll',
            added: 2,
            deleted: 1,
            retained: 8,
            modified: 3
        },
        {
            sessionId: 'session-2',
            analysedAt: '2026-01-02T00:00:00.000Z',
            previousVersion: 'v1',
            newVersion: 'v2',
            added: 4,
            deleted: 2,
            retained: 6,
            modified: 1
        }
    ]);

    assert.equal(data.sessions.length, 2);
    assert.deepEqual(
        data.sessions.map(({ added, deleted, retained, modified }) =>
            [added, deleted, retained, modified]
        ),
        [[2, 1, 8, 3], [4, 2, 6, 1]]
    );
    assert.equal(data.maxValue, 8);
    assert.deepEqual(buildComparisonChartData([]), { sessions: [], maxValue: 0 });
});

test('zone chart displays controlled labels and only API-provided zone aggregates', () => {
    const data = buildZoneChartData([
        { additions: 1, deletions: 0, retained: 9, zone_name: 'PRIVATE_PERSON_MARKER' },
        { additions: 5, deletions: 3, retained: 12, zone_name: 'PRIVATE_PERSON_MARKER' }
    ]);

    assert.deepEqual(data.zones.map(zone => zone.label), ['Zone 0002', 'Zone 0001']);
    assert.deepEqual(
        data.zones.map(({ additions, deletions, retained }) => [additions, deletions, retained]),
        [[5, 3, 12], [1, 0, 9]]
    );
    assert.equal(JSON.stringify(data).includes('PRIVATE_PERSON_MARKER'), false);
    assert.equal(data.maxValue, 12);
});

test('missing aggregate values stay unavailable rather than becoming fabricated zeroes', () => {
    const data = buildComparisonChartData([{
        sessionId: 'session-3',
        added: 0,
        deleted: null,
        retained: undefined,
        modified: 2
    }]);

    assert.equal(data.sessions[0].added, 0);
    assert.equal(data.sessions[0].deleted, null);
    assert.equal(data.sessions[0].retained, null);
    assert.equal(data.sessions[0].modified, 2);
});
