import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { getPool } from '../db/init.js';
import { getLearnerProfile } from '../services/auth.js';
import { logger } from '../utils/logger.js';
import { generateLearningPath, getLearningPath } from '../services/learningPath.js';
import { getLesson, completeLesson } from '../services/lesson.js';
import { getLearnerProgress, getSkillProgress } from '../services/progress.js';
import { getNextRecommendation } from '../services/recommendation.js';
import { getNextRecommendation } from '../services/recommendation.js';
import { createDiagnosticAssessment, submitAssessment } from '../services/assessment.js';

const router = express.Router();

async function getAuthenticatedLearnerId(userId) {
  const learner = await getLearnerProfile(userId);
  if (!learner) {
    const error = new Error('Learner profile not found');
    error.status = 404;
    throw error;
  }
  return learner.id;
}

/**
 * GET /api/learner/dashboard
 * Get learner dashboard data
 */
router.get('/dashboard', authenticate, asyncHandler(async (req, res) => {
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('📊 Dashboard load', { learnerId });
  
  // Get active learning paths
  const pool = getPool();
  const pathsResult = await pool.query(
    'SELECT id, subject_id, goal, status FROM learning_paths WHERE learner_id = $1 AND status = $2 LIMIT 5',
    [learnerId, 'active']
  );
  
  const paths = pathsResult.rows;
  
  res.json({
    activePaths: paths,
    nextAction: paths.length > 0 ? 'Continue learning' : 'Choose a subject to begin'
  });
}));

/**
 * POST /api/learner/goal
 * Set or update learner goal and generate learning path
 */
router.post('/goal', authenticate, asyncHandler(async (req, res) => {
  const { subjectId, goalDescription } = req.body;
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('🎯 Goal selection', { learnerId, subjectId, goalDescription });
  
  // Generate learning path
  const pathData = await generateLearningPath(learnerId, subjectId, goalDescription);
  
  res.status(201).json({
    path: pathData.path,
    topics: pathData.topics,
    startingLevel: pathData.startingLevel,
    message: '✅ Learning path created successfully. Start with the first lesson!'
  });
}));

/**
 * GET /api/learner/path/:pathId
 * Get learning path details with progress
 */
router.get('/path/:pathId', authenticate, asyncHandler(async (req, res) => {
  const { pathId } = req.params;
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('📋 Path view', { pathId, learnerId });
  
  const pathData = await getLearningPath(pathId, learnerId);
  
  res.json({
    path: pathData.path,
    topics: pathData.topics,
    nextLesson: pathData.nextLesson,
    message: pathData.nextLesson ? `Ready to learn: ${pathData.nextLesson.title}` : 'Path complete!'
  });
}));

/**
 * GET /api/learner/lesson/:lessonId
 * Get lesson content
 */
router.get('/lesson/:lessonId', authenticate, asyncHandler(async (req, res) => {
  const { lessonId } = req.params;
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('📖 Lesson view', { lessonId, learnerId });
  
  const lessonData = await getLesson(lessonId, learnerId);
  
  res.json(lessonData);
}));

/**
 * POST /api/learner/lesson/:lessonId/answer
 * Submit lesson answer and get feedback
 */
router.post('/lesson/:lessonId/answer', authenticate, asyncHandler(async (req, res) => {
  // The current lesson schema does not define a trusted answer-key format.
  // Never grade against an answer supplied by the client.
  res.status(501).json({
    error: 'Answer grading is not configured yet',
    message: 'A server-managed question and answer-key schema is required before answers can be graded safely.'
  });
}));

/**
 * POST /api/learner/lesson/:lessonId/complete
 * Mark lesson as completed
 */
router.post('/lesson/:lessonId/complete', authenticate, asyncHandler(async (req, res) => {
  const { lessonId } = req.params;
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('✅ Lesson completion', { lessonId, learnerId });
  
  await completeLesson(lessonId, learnerId);
  
  const pool = getPool();
  const pathResult = await pool.query(
    `SELECT subject_id FROM learning_paths
     WHERE learner_id = $1 AND status = 'active'
     ORDER BY updated_at DESC, id DESC LIMIT 1`,
    [learnerId]
  );
  const subjectId = pathResult.rows[0]?.subject_id;
  const nextLesson = subjectId ? await getNextRecommendation(learnerId, subjectId) : null;
  
  res.json({
    status: 'completed',
    nextLesson,
    message: nextLesson ? `Great work! Next: ${nextLesson.title}` : 'Congratulations on completing this lesson!'
  });
}));

/**
 * GET /api/learner/progress
 * Get learner's overall progress
 */
router.get('/progress', authenticate, asyncHandler(async (req, res) => {
  const { subjectId } = req.query;
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('📈 Progress fetch', { learnerId });
  
  const progress = await getLearnerProgress(learnerId, subjectId);
  const skillProgress = subjectId ? await getSkillProgress(learnerId, subjectId) : [];
  
  res.json({
    overall: progress,
    bySkill: skillProgress
  });
}));

/**
 * POST /api/learner/assessment/diagnostic
 * Start diagnostic assessment
 */
router.post('/assessment/diagnostic', authenticate, asyncHandler(async (req, res) => {
  const { topicId } = req.body;
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('📋 Diagnostic assessment started', { learnerId, topicId });
  
  // Create sample diagnostic questions
  const diagnosticQuestions = [
    { id: 1, text: 'Sample diagnostic question 1', explanation: 'Learn more here' },
    { id: 2, text: 'Sample diagnostic question 2', explanation: 'Learn more here' }
  ];
  
  const assessment = await createDiagnosticAssessment(learnerId, topicId, diagnosticQuestions);
  
  res.status(201).json({
    assessmentId: assessment.id,
    questions: assessment.questions,
    message: 'Answer these questions to determine your starting point'
  });
}));

/**
 * POST /api/learner/assessment/:assessmentId/submit
 * Submit diagnostic assessment
 */
router.post('/assessment/:assessmentId/submit', authenticate, asyncHandler(async (req, res) => {
  const { assessmentId } = req.params;
  const { responses } = req.body;
  const learnerId = await getAuthenticatedLearnerId(req.user.id);
  
  logger.info('📋 Diagnostic assessment submitted', { learnerId, assessmentId });
  
  const assessment = await submitAssessment(assessmentId, learnerId, responses);
  
  res.json({
    assessmentId: assessment.id,
    score: assessment.score,
    message: `You scored ${assessment.score}% - personalized learning path ready!`
  });
}));

export default router;
