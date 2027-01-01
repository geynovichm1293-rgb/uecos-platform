# UECOS Platform

**Version:** 0.1.0 · **Status:** Backend MVP in active development

UECOS is a personalized-learning platform prototype. The current repository contains a Node.js/Express API and PostgreSQL data layer. It does **not** yet contain a learner-facing frontend or a complete learning/assessment product.

## Current stack

- Node.js 18+
- Express 4
- PostgreSQL (pg)
- JWT authentication and bcrypt password hashing
- Joi request validation
- Node.js native test runner
- Docker and GitHub Actions CI

## Run locally

1. Install Node.js 18+ and PostgreSQL.
2. Install dependencies: npm install.
3. Copy .env.example to .env.
4. Set DATABASE_URL to your PostgreSQL database.
5. Replace JWT_SECRET with a private random value at least 32 characters long. Never commit .env.
6. Run migrations: npm run migrate.
7. Optionally seed development data: npm run seed.
8. Start the API: npm run dev.

The API listens on port 3000 by default. GET /health reports service health; it does not verify external AI or analytics providers.

## Commands

| Command | Purpose |
|---|---|
| npm run dev | Start with Node watch mode |
| npm start | Start the API |
| npm run migrate | Apply idempotent schema creation |
| npm run seed | Add development seed records |
| npm run build | Syntax-check JavaScript under src/; does not create a bundle |
| npm test | Run source-level tests under src/ |
| npm run test:security | Run response security-header tests |
| npm run test:accessibility | Check whether a frontend audit can run; currently skips because no frontend exists |
| npm run test:e2e | Run API end-to-end tests; requires a migrated, seeded database and a running API |

The CI workflow provisions PostgreSQL, runs migrations and source tests, seeds the database, starts the API, runs end-to-end tests, and builds the Docker image.

## API overview

- POST /api/auth/register — atomically create a learner account and profile.
- POST /api/auth/login — authenticate an active account and receive a JWT.
- POST /api/auth/logout — client-side logout guidance only; server-side token revocation is not implemented.
- GET /api/auth/me — current authenticated user.
- GET /api/content/subjects and GET /api/content/search — published content discovery.
- POST /api/learner/goal — create a learning path for the authenticated learner.
- GET /api/learner/dashboard, /path/:pathId, /lesson/:lessonId, and /progress — learner-scoped reads.
- Administrator content mutation routes require the administrator role and validated input.
- GET /api/analytics/learner/:learnerId requires an administrator role.

See [API status and request reference](./docs/API.md) and [database schema](./docs/SCHEMA.md).

## Explicitly incomplete capabilities

These endpoints return **501 Not Implemented** rather than pretending to work:
- Lesson answer grading: trusted server-managed lesson question/answer-key format is not defined.
- Diagnostic assessment creation: no real question bank and answer keys are configured.
- Analytics event ingestion: no analytics event table or retention policy exists.

Assessment submission logic is owner-scoped and only scores against server-side answer keys. Questions without trusted keys cannot be scored. No AI provider is integrated. No browser frontend, rate-limiting service, token revocation store, or accessibility audit is configured.

## Security and data-integrity baseline

- Learner routes resolve the learner profile from the authenticated user; caller-supplied learner IDs do not select another learner's data.
- Analytics learner reports require administrator authorization.
- Account and learner-profile creation use a single database transaction.
- Inactive accounts cannot log in.
- Request bodies and search queries are bounded.
- Admin content mutations are validated.
- Learner lesson reads and recommendations exclude unpublished lessons.
- Database values are passed through parameterized queries.
- Provider/API secrets belong in server-side environment or secret management, never browser storage.

These controls are a development baseline, not a completed security audit. Production deployment still requires rate limiting, a token-revocation/session strategy, operational monitoring, backups, privacy/retention policy, and a full threat-model review.

## Repository rules

See [RULES.md](./RULES.md) and [.github/copilot-instructions.md](./.github/copilot-instructions.md) before changing the system.
