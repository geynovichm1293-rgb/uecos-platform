import 'dotenv/config';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool } from '../db/init.js';
import { logger } from '../utils/logger.js';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters before the server can start.');
}
const JWT_EXPIRY = process.env.JWT_EXPIRY || '24h';
const BCRYPT_ROUNDS = Number.parseInt(process.env.BCRYPT_ROUNDS, 10) || 12;
if (BCRYPT_ROUNDS < 10 || BCRYPT_ROUNDS > 14) {
  throw new Error('BCRYPT_ROUNDS must be between 10 and 14.');
}

/**
 * Hash password with bcrypt.
 */
export async function hashPassword(password) {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password must be no more than 72 UTF-8 bytes when using bcrypt.');
  }
  return bcryptjs.hash(password, BCRYPT_ROUNDS);
}

/**
 * Compare password with hash.
 */
export async function comparePassword(password, hash) {
  if (Buffer.byteLength(password, 'utf8') > 72) return false;
  return bcryptjs.compare(password, hash);
}

/**
 * Create a signed JWT. The role is informational; authorization always uses
 * the current role loaded from the database by authentication middleware.
 */
export function createToken(userId, role) {
  return jwt.sign(
    { userId, role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY, algorithm: 'HS256' }
  );
}

/**
 * Verify JWT tokens using an explicit algorithm allowlist.
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (error) {
    logger.warn('Token verification failed', { error: error.message });
    return null;
  }
}

/**
 * Register a new user.
 */
export async function registerUser(email, password, role = 'learner') {
  const pool = getPool();

  try {
    const passwordHash = await hashPassword(password);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, role, status) VALUES ($1, $2, $3, $4) RETURNING id, email, role',
      [email, passwordHash, role, 'active']
    );

    const user = result.rows[0];
    logger.info('User registered successfully', { userId: user.id });
    return user;
  } catch (error) {
    if (error.code === '23505') {
      const conflict = new Error('User with this email already exists');
      conflict.status = 409;
      throw conflict;
    }
    logger.error('User registration failed', { error: error.message });
    throw error;
  }
}

/**
 * Register a learner and profile atomically so a profile failure cannot leave
 * behind an unusable account.
 */
export async function registerLearner(email, password, firstName, lastName, age, gradeLevel) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    const passwordHash = await hashPassword(password);
    await client.query('BEGIN');

    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, role, status)
       VALUES ($1, $2, 'learner', 'active')
       RETURNING id, email, role`,
      [email, passwordHash]
    );
    const user = userResult.rows[0];

    const learnerResult = await client.query(
      `INSERT INTO learners
       (user_id, first_name, last_name, age, grade_level, learning_preferences, accessibility_settings)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [user.id, firstName || null, lastName || null, age ?? null, gradeLevel || null, '{}', '{}']
    );

    await client.query('COMMIT');
    logger.info('Learner registration completed', { userId: user.id });
    return { user, learnerProfile: learnerResult.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') {
      const conflict = new Error('User with this email already exists');
      conflict.status = 409;
      throw conflict;
    }
    logger.error('Learner registration failed', { error: error.message });
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Authenticate an active user and return a JWT.
 */
export async function authenticateUser(email, password) {
  const pool = getPool();

  try {
    const result = await pool.query(
      'SELECT id, email, password_hash, role, status FROM users WHERE email = $1',
      [email]
    );

    const user = result.rows[0];
    if (!user || user.status !== 'active') {
      const error = new Error('Invalid email or password');
      error.status = 401;
      throw error;
    }

    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) {
      const error = new Error('Invalid email or password');
      error.status = 401;
      throw error;
    }

    const token = createToken(user.id, user.role);
    logger.info('User authenticated successfully', { userId: user.id });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      token
    };
  } catch (error) {
    if (error.status === 401) throw error;
    logger.error('Authentication failed', { error: error.message });
    throw error;
  }
}

/**
 * Get a user by ID.
 */
export async function getUserById(userId) {
  const pool = getPool();
  const result = await pool.query(
    'SELECT id, email, role, status, created_at FROM users WHERE id = $1',
    [userId]
  );
  return result.rows[0] || null;
}

/**
 * Create a learner profile.
 */
export async function createLearnerProfile(userId, firstName, lastName, age, gradeLevel) {
  const pool = getPool();

  try {
    const result = await pool.query(
      `INSERT INTO learners (user_id, first_name, last_name, age, grade_level, learning_preferences, accessibility_settings)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, firstName, lastName, age, gradeLevel, '{}', '{}']
    );

    logger.info('Learner profile created', { userId, learnerId: result.rows[0].id });
    return result.rows[0];
  } catch (error) {
    logger.error('Learner profile creation failed', { userId, error: error.message });
    throw error;
  }
}

/**
 * Get a learner profile by user ID.
 */
export async function getLearnerProfile(userId) {
  const pool = getPool();
  const result = await pool.query(
    'SELECT * FROM learners WHERE user_id = $1',
    [userId]
  );
  return result.rows[0] || null;
}
