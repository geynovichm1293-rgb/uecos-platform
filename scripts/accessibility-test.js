import { existsSync } from 'node:fs';

const frontendMarkers = [
  'index.html',
  'src/App.jsx',
  'src/App.tsx',
  'app',
  'pages'
];
const hasFrontend = frontendMarkers.some((path) => existsSync(path));

if (!hasFrontend) {
  console.log('SKIP: No browser-rendered frontend is present in this repository. WCAG/keyboard/screen-reader audits must run against the actual frontend when it is added.');
  process.exit(0);
}

console.error('Accessibility audit not configured: a browser-based WCAG test runner and frontend entry point must be selected before this check can pass.');
process.exit(2);
