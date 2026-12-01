import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    parseManagedUserInput,
    serializeUser
} from '../src/controllers/admin.controller.js';
import { createAnalyticsPayload } from '../src/controllers/analytics.controller.js';

test('admin-managed account input accepts only reviewer/viewer roles', () => {
    const result = parseManagedUserInput({
        name: ' Synthetic Reviewer ',
        email: 'REVIEWER@example.test',
        password: 'synthetic-password-123',
        role: 'reviewer'
    });

    assert.deepEqual(result.value, {
        name: 'Synthetic Reviewer',
        email: 'reviewer@example.test',
        password: 'synthetic-password-123',
        role: 'reviewer'
    });
    assert.match(parseManagedUserInput({
        name: 'Admin Account',
        email: 'admin@example.test',
        password: 'synthetic-password-123',
        role: 'admin'
    }).error, /reviewer or viewer/);
});

test('user serialization never returns password fields', () => {
    const user = serializeUser({
        _id: 'synthetic-user-id',
        name: 'Synthetic User',
        email: 'user@example.test',
        role: 'viewer',
        isActive: true,
        createdAt: '2026-01-02T03:04:05.000Z',
        password: 'must-not-be-returned'
    });

    assert.equal(user.id, 'synthetic-user-id');
    assert.equal(JSON.stringify(user).includes('must-not-be-returned'), false);
});

test('analytics response returns only allowlisted aggregate zone fields', () => {
    const payload = createAnalyticsPayload([{
        sessionId: 'session-latest',
        analysedAt: '2026-01-02T03:04:05.000Z',
        previousVersion: 'v1',
        newVersion: 'v2',
        previousCount: 100,
        newCount: 101,
        added: 2,
        deleted: 1,
        retained: 99,
        modified: 3,
        additionRate: 2,
        deletionRate: 1,
        findings: [],
        zoneStats: [{
            state_ut: 'Synthetic State',
            zone_id: 'Z-1',
            additions: 2,
            record_id: 'must-not-be-returned'
        }]
    }], 1);

    assert.equal(payload.latestZones[0].additions, 2);
    assert.equal('record_id' in payload.latestZones[0], false);
    assert.equal(JSON.stringify(payload).includes('must-not-be-returned'), false);
});
