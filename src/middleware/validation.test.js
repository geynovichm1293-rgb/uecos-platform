import assert from 'node:assert/strict';
import test from 'node:test';
import { validate } from './validation.js';

function runValidation(schema, body) {
  const req = { body };
  const res = {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.payload = payload; return this; }
  };
  let nextCalled = false;
  validate(schema)(req, res, () => { nextCalled = true; });
  return { req, res, nextCalled };
}

test('register validation normalizes email and strips unknown fields', () => {
  const result = runValidation('register', {
    email: '  STUDENT@example.com ',
    password: 'LongEnoughPassword123',
    unexpected: 'discard me'
  });
  assert.equal(result.nextCalled, true);
  assert.equal(result.req.body.email, 'student@example.com');
  assert.equal('unexpected' in result.req.body, false);
});

test('register validation rejects weak passwords and malformed email', () => {
  const result = runValidation('register', { email: 'not-an-email', password: 'short' });
  assert.equal(result.nextCalled, false);
  assert.equal(result.res.statusCode, 400);
  assert.equal(result.res.payload.error, 'Validation failed');
});

test('unknown schema names fail at configuration time', () => {
  assert.throws(() => validate('missing-schema'), /Unknown validation schema/);
});
