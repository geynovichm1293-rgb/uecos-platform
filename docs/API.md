# UECOS Platform API Reference

Version 0.1.0. All routes are served from the API base URL (default http://localhost:3000). Protected routes require Authorization: Bearer <token>.

## Service

### GET /health
Returns API process status and version. It does not test provider connectivity, analytics storage, or database readiness after startup.

## Authentication

### POST /api/auth/register
Creates a learner account and learner profile atomically.

Request:
~~~json
{
  "email": "learner@example.com",
  "password": "A-long-password-123",
  "firstName": "Alex",
  "lastName": "Learner",
  "age": 15,
  "gradeLevel": "10"
}
~~~

Password validation requires at least 12 characters. Bcrypt input is additionally limited to 72 UTF-8 bytes. Email is normalized to lowercase. Successful response: 201 with user and learner.

### POST /api/auth/login
Authenticates an active user and returns a JWT. Inactive accounts are rejected.

### POST /api/auth/logout
Requires a valid JWT. Returns client-side logout guidance. **The server does not revoke or blacklist issued tokens yet.** The client must discard its token.

### GET /api/auth/me
Returns the authenticated user and learner profile.

## Content discovery

### GET /api/content/subjects
Lists published subjects.

### GET /api/content/search?q=<term>&type=<type>
Searches published subjects, topics, and/or lessons. Query length must be 2–100 characters. type must be all, subject, topic, or lesson.

## Learner

### GET /api/learner/dashboard
Returns active paths belonging to the authenticated learner.

### POST /api/learner/goal
Creates a learning path for the authenticated learner.

Request:
~~~json
{ "subjectId": 1, "goalDescription": "Learn fractions" }
~~~

### GET /api/learner/path/:pathId
Returns a path only when it belongs to the authenticated learner. Recommendations and lesson counts exclude unpublished lessons.

### GET /api/learner/lesson/:lessonId
Returns published lesson content and the authenticated learner's progress. PostgreSQL JSONB content is returned as JSON.

### POST /api/learner/lesson/:lessonId/complete
Marks a published lesson complete for the authenticated learner and may return the next published recommendation.

### GET /api/learner/progress?subjectId=<id>
Returns the authenticated learner's progress. A caller-supplied learner_id parameter is not used to change data scope.

### POST /api/learner/lesson/:lessonId/answer
**501 Not Implemented**

Answer grading is disabled until the lesson content format defines server-managed questions and correct answers. The API will not accept a client-supplied correctAnswer as a grading authority.

### POST /api/learner/assessment/diagnostic
**501 Not Implemented**

A real question bank and server-managed answer keys have not been configured.

### POST /api/learner/assessment/:assessmentId/submit
Submits responses only for an in-progress assessment owned by the authenticated learner. Scoring is derived from trusted correctAnswer fields stored with the assessment questions; client-supplied isCorrect flags are ignored. Missing answer keys, incomplete answers, and duplicate question responses are rejected.

## Administrator content management

The following routes require an administrator JWT and validated request bodies:
- POST /api/content/admin/subject
- POST /api/content/admin/topic
- POST /api/content/admin/lesson
- PATCH /api/content/admin/lesson/:lessonId
- POST /api/content/admin/publish/:lessonId

## Analytics

### POST /api/analytics/event
**501 Not Implemented**

Event persistence is not configured. No analytics event table or retention policy currently exists.

### GET /api/analytics/learner/:learnerId
Requires an administrator JWT.

## Error responses

Responses include an error message and HTTP status. Development mode may include a stack trace; production mode hides internal details for server errors.

Common statuses:
- 200 success
- 201 created
- 400 invalid input
- 401 missing or invalid authentication
- 403 insufficient role permissions
- 404 resource not found or not owned by the learner
- 409 conflict or invalid resource state
- 501 capability intentionally not implemented
- 500 unexpected server failure

## Security notes

- Keep JWT and database secrets server-side.
- Do not expose provider credentials in browser code.
- Do not trust learner IDs, roles, scores, or correctness flags supplied by clients.
- The API currently has no server-side token revocation or distributed rate limiter; treat this as an MVP, not a production-hardened deployment.
