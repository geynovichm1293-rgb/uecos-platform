import assert from 'assert';
process.env.JWT_SECRET ||= 'test-only-secret-for-automated-tests-at-least-32-chars';
const { hashPassword, comparePassword, createToken, verifyToken } = await import('../auth.js');

const test = await import('node:test');

test.describe('Authentication Service', () => {
  test.it('should hash and compare passwords correctly', async () => {
    const password = 'TestPassword123!';
    const hash = await hashPassword(password);
    
    assert.ok(hash !== password, 'Hash should differ from password');
    
    const isValid = await comparePassword(password, hash);
    assert.strictEqual(isValid, true, 'Password comparison should succeed');
    
    const isInvalid = await comparePassword('WrongPassword', hash);
    assert.strictEqual(isInvalid, false, 'Invalid password should not match');
  });
  
  test.it('should create and verify JWT tokens', () => {
    const userId = 123;
    const role = 'learner';
    const token = createToken(userId, role);
    
    assert.ok(token, 'Token should be created');
    
    const payload = verifyToken(token);
    assert.strictEqual(payload.userId, userId, 'Token should contain correct userId');
    assert.strictEqual(payload.role, role, 'Token should contain correct role');
  });
  
  test.it('should reject invalid tokens', () => {
    const invalidToken = 'invalid.token.here';
    const payload = verifyToken(invalidToken);
    
    assert.strictEqual(payload, null, 'Invalid token should return null');
  });
});

test.it('rejects passwords that exceed bcrypt UTF-8 input limits', async () => {
  await assert.rejects(hashPassword('é'.repeat(37)), /72 UTF-8 bytes/);
  const hash = await hashPassword('SafePassword123!');
  assert.equal(await comparePassword('é'.repeat(37), hash), false);
});
