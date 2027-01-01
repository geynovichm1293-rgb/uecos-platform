import Joi from 'joi';
import { logger } from '../utils/logger.js';

const schemas = {
  register: Joi.object({
    email: Joi.string().trim().lowercase().email().max(255).required(),
    password: Joi.string().min(12).max(128).required(),
    firstName: Joi.string().trim().max(100).optional(),
    lastName: Joi.string().trim().max(100).optional(),
    age: Joi.number().integer().min(2).max(120).optional(),
    gradeLevel: Joi.string().trim().max(50).optional()
  }),
  login: Joi.object({
    email: Joi.string().trim().lowercase().email().max(255).required(),
    password: Joi.string().max(128).required()
  }),
  subject: Joi.object({
    name: Joi.string().trim().min(1).max(255).required(),
    description: Joi.string().max(2000).allow('').optional(),
    ageRangeMin: Joi.number().integer().min(0).max(120).optional(),
    ageRangeMax: Joi.number().integer().min(0).max(120).optional()
  }),
  topic: Joi.object({
    subjectId: Joi.number().integer().positive().required(),
    name: Joi.string().trim().min(1).max(255).required(),
    description: Joi.string().max(2000).allow('').optional()
  }),
  lesson: Joi.object({
    skillId: Joi.number().integer().positive().required(),
    title: Joi.string().trim().min(1).max(255).required(),
    description: Joi.string().max(2000).allow('').optional(),
    content: Joi.alternatives().try(Joi.object(), Joi.array()).required(),
    durationMinutes: Joi.number().integer().min(1).max(1440).optional()
  }),
  lessonUpdate: Joi.object({
    title: Joi.string().trim().min(1).max(255).optional(),
    description: Joi.string().max(2000).allow('').optional(),
    content: Joi.alternatives().try(Joi.object(), Joi.array()).optional()
  }).min(1),
  goal: Joi.object({
    subjectId: Joi.number().integer().required(),
    goalDescription: Joi.string().max(500).required()
  }),
  answer: Joi.object({
    questionId: Joi.number().integer().required(),
    answer: Joi.string().max(5000).required()
  })
};

export function validate(schema) {
  const schemaDefinition = schemas[schema];
  if (!schemaDefinition) {
    throw new Error(`Unknown validation schema: ${schema}`);
  }

  return (req, res, next) => {
    const { error, value } = schemaDefinition.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      logger.warn('Validation failed', {
        schema,
        errors: error.details.map(detail => detail.message)
      });

      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    req.body = value;
    next();
  };
}
