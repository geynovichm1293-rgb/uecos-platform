# Project Engineering Rules

Read this file before changing code. Also read the repository README, relevant architecture/API/schema docs, and existing tests before implementation.

## Working method
- Inspect the existing stack and conventions first; do not replace working architecture just to standardize it.
- Make the smallest complete change that solves the task. Preserve unrelated behavior and user data.
- Trace features end-to-end: UI, API, validation, authorization, persistence, errors, and tests.
- Never claim a feature, integration, deployment, or test works unless it was actually verified.
- Keep original source documents unchanged. Put derived notes in clearly named files and record provenance.

## Web quality
- Use semantic HTML5 landmarks and meaningful heading order.
- Make layouts responsive from small screens upward; verify desktop and mobile breakpoints.
- Meet WCAG 2.2 AA where applicable: keyboard access, visible focus, labels, accessible names, reduced-motion support, and sufficient text/UI contrast.
- Lazy-load below-the-fold images; set width/height or aspect ratio to reduce layout shift. Do not lazy-load the primary above-the-fold/LCP image.
- Use modern image formats when supported, responsive image sizes, and descriptive alt text (empty alt for decorative images).
- Minimize JavaScript and dependencies. Prefer platform APIs and CSS for simple presentation/animation.
- Avoid render-blocking assets, unnecessary network requests, layout shifts, and oversized bundles.
- Add page titles, descriptions, canonical URLs where appropriate, Open Graph metadata, and structured data only when accurate.
- Keep secrets out of source control. Validate and sanitize untrusted input; enforce authorization on the server, not only in the UI.

## Design system
- Prefer shared design tokens (CSS custom properties) for color, typography, spacing, radii, shadows, and motion.
- Components must be reusable but remain appropriate to the site's framework and brand. Do not force identical branding or page layouts across unrelated products.
- Maintain clear states for hover, focus, active, disabled, loading, empty, success, and error.
- Respect prefers-reduced-motion and avoid animation that blocks interaction.

## Verification
- Run the repository's existing tests, lint, build, and relevant security/accessibility checks after changes.
- For UI changes, verify navigation and every affected interactive control; check console/network errors when a browser environment is available.
- For SEO/performance audits, use Lighthouse or Unlighthouse only against an actual runnable/deployed frontend. Record the URL, date, tool/version, and findings.
- Report exact commands run, results, and any checks that could not be run.


## UECOS-specific constraints
- This repository is an ES-module Node.js application using Express and PostgreSQL-related services. Preserve its current Node.js >=18 baseline unless a deliberate migration is approved.
- Keep API contracts and database schema changes synchronized with `docs/API.md`, `docs/SCHEMA.md`, migrations, and tests.
- Do not introduce a frontend framework or CSS component library until the actual frontend application and its build pipeline are present.
- Treat learner data, authentication tokens, and educational records as sensitive. Apply least privilege and avoid logging secrets or personal learner data.
