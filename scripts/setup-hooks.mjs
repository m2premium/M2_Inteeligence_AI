/**
 * Enables the repository's versioned .githooks directory for local pre-commit guards.
 * Run once per clone: node scripts/setup-hooks.mjs
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const hookPath = path.join(process.cwd(), '.githooks', 'pre-commit');
if (fs.existsSync(hookPath)) {
  try {
    fs.chmodSync(hookPath, 0o755);
  } catch {
    // Windows filesystems ignore POSIX mode bits safely
  }
}

execSync('git config core.hooksPath .githooks', { stdio: 'inherit' });
console.log('[M2 Hooks] Enabled core.hooksPath -> .githooks');
