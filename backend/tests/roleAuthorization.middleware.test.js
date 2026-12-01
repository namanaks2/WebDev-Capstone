import assert from 'node:assert/strict';
import { test } from 'node:test';

import authorizeRoles from '../src/middleware/roleAuthorization.middleware.js';

const checkAuthorization = (role, allowedRoles) => {
    const req = role ? { user: { role } } : {};
    const result = { status: 200, body: undefined, nextCalled: false };
    const res = {
        status(status) {
            result.status = status;
            return this;
        },
        json(body) {
            result.body = body;
            return this;
        }
    };

    authorizeRoles(...allowedRoles)(req, res, () => {
        result.nextCalled = true;
    });

    return result;
};

test('requires an authenticated user', () => {
    const result = checkAuthorization(undefined, ['admin', 'reviewer']);

    assert.equal(result.status, 401);
    assert.equal(result.nextCalled, false);
});

test('denies viewers access to reviewer and admin write operations', () => {
    const result = checkAuthorization('viewer', ['admin', 'reviewer']);

    assert.equal(result.status, 403);
    assert.equal(result.nextCalled, false);
});

test('allows reviewers to perform reviewer operations', () => {
    const result = checkAuthorization('reviewer', ['admin', 'reviewer']);

    assert.equal(result.status, 200);
    assert.equal(result.nextCalled, true);
});

test('denies reviewers and allows admins for admin-only operations', () => {
    const reviewerResult = checkAuthorization('reviewer', ['admin']);
    const adminResult = checkAuthorization('admin', ['admin']);

    assert.equal(reviewerResult.status, 403);
    assert.equal(reviewerResult.nextCalled, false);
    assert.equal(adminResult.status, 200);
    assert.equal(adminResult.nextCalled, true);
});
