import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    MlServiceError,
    requestMlReview,
    sanitizeMlReview
} from '../src/services/mlReview.service.js';

const zones = [
    {
        state_ut: 'Synthetic State',
        zone_id: 'Z-1',
        zone_name: 'Zone 1',
        previousCount: 100,
        newCount: 100,
        additions: 1,
        deletions: 0,
        retained: 99,
        additionRate: 1,
        deletionRate: 0
    },
    {
        state_ut: 'Synthetic State',
        zone_id: 'Z-2',
        zone_name: 'Zone 2',
        previousCount: 100,
        newCount: 100,
        additions: 1,
        deletions: 0,
        retained: 99,
        additionRate: 1,
        deletionRate: 0
    },
    {
        state_ut: 'Synthetic State',
        zone_id: 'Z-3',
        zone_name: 'Zone 3',
        previousCount: 100,
        newCount: 100,
        additions: 1,
        deletions: 0,
        retained: 99,
        additionRate: 1,
        deletionRate: 0
    },
    {
        state_ut: 'Synthetic State',
        zone_id: 'Z-4',
        zone_name: 'Zone 4',
        previousCount: 100,
        newCount: 100,
        additions: 20,
        deletions: 0,
        retained: 80,
        additionRate: 20,
        deletionRate: 0
    }
];

function reviewResponse(overrides = {}) {
    return {
        status: 'completed',
        model: 'unsupervised_aggregate_statistics',
        method: 'median_mad_iqr',
        zone_count: 4,
        anomalies: [{
            state_ut: 'Synthetic State',
            zone_id: 'Z-4',
            zone_name: 'untrusted model label',
            metric: 'additionRate',
            observed_rate: 20,
            median_rate: 1,
            difference: 19,
            method: 'modified_z_score',
            explanation: 'untrusted model explanation'
        }],
        notice: 'untrusted notice',
        ...overrides
    };
}

test('sanitizes model output using only stored zone labels and fixed explanatory text', () => {
    const result = sanitizeMlReview(reviewResponse(), zones);

    assert.equal(result.anomalies.length, 1);
    assert.equal(result.anomalies[0].zone_name, 'Zone 4');
    assert.equal(result.anomalies[0].explanation, 'addition rate 20.00% versus a zone median of 1.00%.');
    assert.equal(result.notice.includes('untrusted'), false);
    assert.equal('notice' in result, true);
    assert.equal('record_id' in result.anomalies[0], false);
});

test('rejects review findings that do not match a stored zone aggregate', () => {
    assert.throws(
        () => sanitizeMlReview(reviewResponse({
            anomalies: [{
                ...reviewResponse().anomalies[0],
                state_ut: 'Other State'
            }]
        }), zones),
        error => error instanceof MlServiceError && error.status === 502
    );
});

test('returns an explicit unavailable error when the ML service is unconfigured', async t => {
    const oldUrl = process.env.ML_SERVICE_URL;
    const oldToken = process.env.ML_SERVICE_TOKEN;
    delete process.env.ML_SERVICE_URL;
    delete process.env.ML_SERVICE_TOKEN;
    t.after(() => {
        if (oldUrl === undefined) delete process.env.ML_SERVICE_URL;
        else process.env.ML_SERVICE_URL = oldUrl;
        if (oldToken === undefined) delete process.env.ML_SERVICE_TOKEN;
        else process.env.ML_SERVICE_TOKEN = oldToken;
    });

    await assert.rejects(
        requestMlReview('synthetic-session', zones),
        error => error instanceof MlServiceError && error.status === 503
    );
});

test('sends only allowlisted aggregate fields to the ML service', async t => {
    const oldUrl = process.env.ML_SERVICE_URL;
    const oldToken = process.env.ML_SERVICE_TOKEN;
    const originalFetch = globalThis.fetch;
    const marker = 'SYNTHETIC_PERSONAL_LABEL_MARKER@example.test';
    process.env.ML_SERVICE_URL = 'http://127.0.0.1:8000/';
    process.env.ML_SERVICE_TOKEN = 'synthetic-service-token';
    const forwardedZones = [];
    globalThis.fetch = async (url, options) => {
        assert.equal(url, 'http://127.0.0.1:8000/v1/review');
        assert.equal(options.headers['X-ML-Service-Token'], 'synthetic-service-token');
        const request = JSON.parse(options.body);
        forwardedZones.push(request.zoneStats);
        assert.equal(options.body.includes(marker), false);
        const zone = request.zoneStats[3];
        return Response.json(reviewResponse({
            anomalies: [{
                ...reviewResponse().anomalies[0],
                state_ut: zone.state_ut,
                zone_id: zone.zone_id,
                zone_name: zone.zone_name
            }]
        }));
    };
    t.after(() => {
        globalThis.fetch = originalFetch;
        if (oldUrl === undefined) delete process.env.ML_SERVICE_URL;
        else process.env.ML_SERVICE_URL = oldUrl;
        if (oldToken === undefined) delete process.env.ML_SERVICE_TOKEN;
        else process.env.ML_SERVICE_TOKEN = oldToken;
    });

    const unsafeZones = zones.map((zone, index) => ({
        ...zone,
        state_ut: `${marker}-${index}`,
        zone_id: `${marker}-${index}`,
        zone_name: marker,
        globalAdditions: 4,
        record_id: 'must-not-be-forwarded'
    }));

    const result = await requestMlReview('synthetic-session', unsafeZones);

    assert.equal(forwardedZones.length, 1);
    assert.equal('globalAdditions' in forwardedZones[0][0], false);
    assert.equal('record_id' in forwardedZones[0][0], false);
    assert.deepEqual(Object.keys(forwardedZones[0][0]), [
        'state_ut',
        'zone_id',
        'zone_name',
        'previousCount',
        'newCount',
        'additions',
        'deletions',
        'retained',
        'additionRate',
        'deletionRate'
    ]);
    assert.equal(result.anomalies[0].zone_id, 'ZONE-0004');
    assert.equal(result.anomalies[0].zone_name, 'Zone 0004');
    assert.equal(JSON.stringify(result).includes(marker), false);
});
