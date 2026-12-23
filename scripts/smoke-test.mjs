/**
 * M2 Automated CI/CD Smoke & Shared-Contract Verification Test
 * Runs with zero external test dependencies inside Node 22 or GitHub Actions.
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = process.cwd();

function testRequiredInfraFiles() {
  const required = [
    'Dockerfile',
    'docker-compose.yml',
    '.dockerignore',
    '.devcontainer/devcontainer.json',
    'tsconfig.base.json',
    'tsconfig.monorepo.json',
    'packages/core-contracts/package.json',
    'packages/core-contracts/tsconfig.json',
    'packages/core-contracts/src/index.ts',
    '.github/workflows/ci-cd.yml',
    '.env.example',
    'scripts/check-secrets.mjs',
  ];

  for (const rel of required) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing required infrastructure file: ${rel}`);
  }
}

function testEnvExampleSafety() {
  const content = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf-8');
  assert.ok(!/AIza[A-Za-z0-9_-]{25,}/.test(content), '.env.example must not contain a real Google API key.');
  assert.ok(!/sk-[A-Za-z0-9]{20,}/.test(content), '.env.example must not contain a real OpenAI/LLM secret key.');
  assert.ok(content.includes('GEMINI_API_KEY='), '.env.example should document GEMINI_API_KEY.');
}

function testSharedContractsExports() {
  const contracts = fs.readFileSync(
    path.join(ROOT, 'packages/core-contracts/src/index.ts'),
    'utf-8'
  );
  const expectedSymbols = [
    'M2_ECOSYSTEM_APPS',
    'M2AuthIdentity',
    'M2ApiResponse',
    'validateEmail',
    'validateSemVer',
    'validateAuthCredentials',
    'M2TelemetryEvent',
  ];
  for (const sym of expectedSymbols) {
    assert.ok(contracts.includes(sym), `Shared contract missing symbol: ${sym}`);
  }
}

function run() {
  testRequiredInfraFiles();
  testEnvExampleSafety();
  testSharedContractsExports();
  console.log('[M2 Smoke Test] PASSED: Infrastructure, .env.example safety, and shared contracts verified.');
}

run();
