import assert from 'node:assert/strict';
import { test } from 'node:test';

import { provisionInitialAdmin } from '../src/services/adminProvisioning.service.js';

function fakeUserModel(existing = null) {
    const created = [];
    return {
        created,
        async findOne() {
            return existing;
        },
        async create(user) {
            created.push(user);
            return user;
        }
    };
}

test('skips initial admin provisioning when credentials are not configured', async () => {
    const model = fakeUserModel();
    assert.equal(await provisionInitialAdmin({}, model), 'skipped');
    assert.deepEqual(model.created, []);
});

test('creates an administrator only from complete valid environment configuration', async () => {
    const model = fakeUserModel();
    const result = await provisionInitialAdmin({
        INITIAL_ADMIN_NAME: 'Initial Admin',
        INITIAL_ADMIN_EMAIL: 'admin@example.test',
        INITIAL_ADMIN_PASSWORD: 'synthetic-password-123'
    }, model);

    assert.equal(result, 'created');
    assert.equal(model.created.length, 1);
    assert.equal(model.created[0].role, 'admin');
    assert.equal(model.created[0].email, 'admin@example.test');
});

test('refuses to promote an existing non-admin account through provisioning', async () => {
    const model = fakeUserModel({ role: 'viewer' });
    await assert.rejects(
        provisionInitialAdmin({
            INITIAL_ADMIN_EMAIL: 'admin@example.test',
            INITIAL_ADMIN_PASSWORD: 'synthetic-password-123'
        }, model),
        /already belongs to a non-admin/
    );
    assert.deepEqual(model.created, []);
});
