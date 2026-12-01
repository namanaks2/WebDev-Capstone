import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    answerChatQuestion,
    createChatContext
} from '../src/services/chat.service.js';

const marker = 'SYNTHETIC_PRIVATE_ZONE_LABEL_MARKER@example.test';
const syntheticSessions = [{
    analysedAt: '2026-01-02T03:04:05.000Z',
    previousVersion: marker,
    newVersion: marker,
    previousCount: 100,
    newCount: 101,
    added: 2,
    deleted: 1,
    retained: 99,
    modified: 3,
    additionRate: 2,
    deletionRate: 1,
    findings: [{ anomalyType: 'high_addition' }],
    zoneStats: [{
        state_ut: marker,
        zone_id: marker,
        zone_name: marker,
        previousCount: 100,
        newCount: 101,
        additions: 2,
        deletions: 1,
        additionRate: 2,
        deletionRate: 1,
        flagged: false,
        voter_name: 'must not be forwarded'
    }]
}];

test('creates aggregate-only assistant context and gives transparent local fallback answers', async t => {
    const oldKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    t.after(() => {
        if (oldKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = oldKey;
    });

    const context = createChatContext(syntheticSessions);
    const response = await answerChatQuestion('Summarize the latest comparison', context);

    assert.equal(response.provider, 'local-fallback');
    assert.match(response.answer, /2 added/);
    assert.equal(JSON.stringify(context).includes('must not be forwarded'), false);
    assert.equal(JSON.stringify(context).includes(marker), false);

    const rolesAnswer = await answerChatQuestion('What roles are available?', context);
    assert.match(rolesAnswer.answer, /Admins can manage reviewer\/viewer accounts/);
    const geographyAnswer = await answerChatQuestion('Can I see a map?', context);
    assert.match(geographyAnswer.answer, /no verified geographic boundary/);
});

test('uses only configured Gemini and returns extracted text output', async t => {
    const oldKey = process.env.GEMINI_API_KEY;
    const oldModel = process.env.GEMINI_MODEL;
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.GEMINI_MODEL = 'test-model';
    t.after(() => {
        if (oldKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = oldKey;
        if (oldModel === undefined) delete process.env.GEMINI_MODEL;
        else process.env.GEMINI_MODEL = oldModel;
    });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
        assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
        assert.equal(options.headers['x-goog-api-key'], 'test-key');
        const requestBody = JSON.parse(options.body);
        assert.equal(requestBody.model, 'test-model');
        assert.equal(requestBody.input.includes('must not be forwarded'), false);
        assert.equal(requestBody.input.includes(marker), false);
        return Response.json({
            steps: [{
                type: 'model_output',
                content: [{ type: 'text', text: 'Aggregate summary.' }]
            }]
        });
    };
    t.after(() => {
        globalThis.fetch = originalFetch;
    });

    const response = await answerChatQuestion(
        'Summarize the latest comparison',
        createChatContext(syntheticSessions)
    );
    assert.deepEqual(response, { answer: 'Aggregate summary.', provider: 'gemini' });
});
