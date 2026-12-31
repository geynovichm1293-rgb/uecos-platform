import { getPool } from '../db/init.js';
import { logger } from '../utils/logger.js';

/**
 * Create assessment for learner to diagnose current level
 */
export async function createDiagnosticAssessment(learnerId, topicId, questions) {
  const pool = getPool();
  
  try {
    const result = await pool.query(
      `INSERT INTO assessments (learner_id, topic_id, questions, assessment_type, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [learnerId, topicId, JSON.stringify(questions), 'diagnostic', 'in_progress']
    );
    
    logger.info('📊 Diagnostic assessment created', { learnerId, topicId });
    return result.rows[0];
  } catch (error) {
    logger.error('❌ Assessment creation failed', { error: error.message });
    throw error;
  }
}

/**
 * Submit assessment responses
 */
export async function submitAssessment(assessmentId, learnerId, responses) {
  const pool = getPool();

  if (!Array.isArray(responses) || responses.length === 0) {
    const error = new Error('Responses must be a non-empty array');
    error.status = 400;
    throw error;
  }

  try {
    const existing = await pool.query(
      `SELECT id, questions, status FROM assessments
       WHERE id = $1 AND learner_id = $2`,
      [assessmentId, learnerId]
    );

    if (existing.rows.length === 0 || existing.rows[0].status !== 'in_progress') {
      const error = new Error('Assessment not found, already completed, or not owned by this learner');
      error.status = 404;
      throw error;
    }

    const questions = existing.rows[0].questions;
    const score = calculateScore(questions, responses);
    const result = await pool.query(
      `UPDATE assessments
       SET responses = $1, score = $2, status = $3, completed_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND learner_id = $5 AND status = 'in_progress'
       RETURNING *`,
      [JSON.stringify(responses), score, 'completed', assessmentId, learnerId]
    );

    if (result.rows.length === 0) {
      const error = new Error('Assessment was already submitted');
      error.status = 409;
      throw error;
    }

    logger.info('Assessment submitted', { assessmentId, learnerId, score });
    return result.rows[0];
  } catch (error) {
    if (error.status) throw error;
    logger.error('Assessment submission failed', { error: error.message });
    throw error;
  }
}

/**
 * Get assessment details
 */
export async function getAssessment(assessmentId) {
  const pool = getPool();
  
  const result = await pool.query(
    'SELECT * FROM assessments WHERE id = $1',
    [assessmentId]
  );
  
  return result.rows[0] || null;
}

/**
 * Calculate score from responses
 */
export function calculateScore(questions, responses) {
  const questionList = Array.isArray(questions) ? questions : [];
  if (questionList.length === 0) {
    const error = new Error('Assessment has no configured questions');
    error.status = 409;
    throw error;
  }

  if (responses.length !== questionList.length) {
    const error = new Error('A response is required for every assessment question');
    error.status = 400;
    throw error;
  }

  const byId = new Map(questionList.map(question => [String(question.id), question]));
  const answered = new Set();
  let correctCount = 0;

  for (const response of responses) {
    const question = byId.get(String(response?.questionId));
    if (!question || answered.has(String(response?.questionId)) || typeof question.correctAnswer !== 'string') {
      const error = new Error('A trusted server-side answer key is not configured for every question');
      error.status = 409;
      throw error;
    }
    answered.add(String(response.questionId));
    if (normalizeAnswer(response.answer) === normalizeAnswer(question.correctAnswer)) {
      correctCount += 1;
    }
  }

  return Math.round((correctCount / questionList.length) * 100);
}

function normalizeAnswer(value) {
  return String(value ?? '').trim().toLocaleLowerCase();
}

/**
 * Determine starting level based on assessment score
 */
export function determineStartingLevel(score) {
  if (score >= 80) return 'LIKELY_MASTERED';
  if (score >= 60) return 'PRACTICING';
  if (score >= 40) return 'DEVELOPING';
  if (score >= 20) return 'INTRODUCED';
  return 'NOT_ASSESSED';
}
