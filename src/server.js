import 'dotenv/config';
import express from 'express';
import { initializeDatabase } from './db/init.js';
import { errorHandler } from './middleware/errorHandler.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { logger } from './utils/logger.js';
import authRoutes from './routes/auth.js';
import learnerRoutes from './routes/learner.js';
import contentRoutes from './routes/content.js';
import analyticsRoutes from './routes/analytics.js';

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Security headers must run before routes so all responses receive them.
app.use(securityHeaders);

// Bound request body parsing to reduce memory-exhaustion risk.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/learner', learnerRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    version: '0.1.0'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
    method: req.method
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Initialize database and start server
(async () => {
  try {
    logger.info('Initializing database...');
    await initializeDatabase();
    logger.info('Database initialized successfully');

    const server = app.listen(PORT, () => {
      logger.info(`UECOS Platform server running on port ${PORT}`);
      logger.info(`Environment: ${NODE_ENV}`);
      logger.info(`Base URL: ${process.env.BASE_URL || `http://localhost:${PORT}`}`);
    });

    const shutdown = async (signal) => {
      logger.info(`Received ${signal}; shutting down gracefully`);
      server.close(async () => {
        try {
          const { closeDatabase } = await import('./db/init.js');
          await closeDatabase();
          process.exit(0);
        } catch (error) {
          logger.error('Graceful shutdown failed', { error: error.message });
          process.exit(1);
        }
      });
    };

    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
})();

export default app;
