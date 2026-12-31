import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, ['--test', 'src/middleware/securityHeaders.test.js'], { stdio: 'inherit' });
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
