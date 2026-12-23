/**
 * M2 Environment Drift Checker
 * Verifies local/CI Node runtime matches .nvmrc and required evergreen automation files exist.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const warnings = [];
const errors = [];

const nvmrcPath = path.join(ROOT, '.nvmrc');
if (!fs.existsSync(nvmrcPath)) {
  errors.push('Missing .nvmrc runtime version pin.');
} else {
  const expectedMajor = fs.readFileSync(nvmrcPath, 'utf-8').trim().replace(/^v/, '').split('.')[0];
  const currentMajor = process.versions.node.split('.')[0];
  if (expectedMajor && currentMajor !== expectedMajor) {
    warnings.push(
      `Node version drift: local runtime is v${process.versions.node}, expected major v${expectedMajor} (.nvmrc).`
    );
  }
}

const requiredFiles = [
  '.node-version',
  '.editorconfig',
  '.github/dependabot.yml',
  'renovate.json',
  '.github/workflows/ci-cd.yml',
  '.github/workflows/security-scan.yml',
  '.githooks/pre-commit',
  'playwright.config.mjs',
  'tests/e2e/smoke.spec.mjs',
  'scripts/check-secrets.mjs',
  'scripts/check-bundle-budget.mjs',
  'Dockerfile',
  'docker-compose.yml',
  '.devcontainer/devcontainer.json',
];

for (const rel of requiredFiles) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    errors.push(`Missing evergreen environment file: ${rel}`);
  }
}

if (!fs.existsSync(path.join(ROOT, 'package-lock.json')) && !fs.existsSync(path.join(ROOT, 'bun.lock'))) {
  warnings.push('No lockfile found (package-lock.json or bun.lock). Builds may drift.');
}

if (warnings.length > 0) {
  for (const w of warnings) {
    console.warn(`[M2 Env Drift] WARN: ${w}`);
  }
}

if (errors.length > 0) {
  for (const e of errors) {
    console.error(`[M2 Env Drift] ERROR: ${e}`);
  }
  process.exit(1);
}

console.log(
  `[M2 Env Drift] PASSED: Node v${process.versions.node}, ${requiredFiles.length} evergreen files verified.`
);
