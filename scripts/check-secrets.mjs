/**
 * M2 Secret & Environment Hygiene Scanner
 * Fails with exit code 1 if potential hardcoded credentials or private keys are found in source files.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SCAN_TARGETS = ['src', 'server', 'packages', 'server.ts', '.env.example'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'data', 'public']);
const ALLOWED_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.example']);

const SECRET_RULES = [
  { name: 'Google API Key', regex: /AIza[0-9A-Za-z_-]{30,}/g },
  { name: 'OpenAI / Generic Secret Key', regex: /\bsk-[0-9A-Za-z]{24,}\b/g },
  { name: 'GitHub Personal Access Token', regex: /\bghp_[0-9A-Za-z]{30,}\b/g },
  { name: 'AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Private Key Block', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { name: 'Vault Token', regex: /\bhvs\.[0-9A-Za-z_-]{20,}\b/g },
];

const PLACEHOLDER_HINTS = [
  'MY_GEMINI_API_KEY',
  'REDACTED',
  'EXAMPLE',
  'PLACEHOLDER',
  'YOUR_',
  'sampleDefaultKeyForInternalTesting',
];

const findings = [];

function walk(targetPath) {
  if (!fs.existsSync(targetPath)) return;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    const ext = path.extname(targetPath);
    if (!ALLOWED_EXTENSIONS.has(ext) && path.basename(targetPath) !== '.env.example') return;
    scanFile(targetPath);
    return;
  }
  if (!stat.isDirectory()) return;
  const entries = fs.readdirSync(targetPath, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    walk(path.join(targetPath, entry.name));
  }
}

function scanFile(filePath) {
  let content = '';
  try {
    content = fs.readFileSync(filePath, 'utf-8');
  } catch {
    return;
  }
  const rel = path.relative(ROOT, filePath);
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (PLACEHOLDER_HINTS.some((hint) => line.includes(hint))) continue;
    for (const rule of SECRET_RULES) {
      rule.regex.lastIndex = 0;
      if (rule.regex.test(line)) {
        findings.push({ file: rel, line: i + 1, rule: rule.name });
      }
    }
  }
}

for (const target of SCAN_TARGETS) {
  walk(path.join(ROOT, target));
}

if (findings.length > 0) {
  console.error('[M2 Secret Scan] FAILED: Potential secret(s) detected:');
  for (const f of findings) {
    console.error(`  - ${f.file}:${f.line} (${f.rule})`);
  }
  process.exit(1);
}

console.log('[M2 Secret Scan] PASSED: Zero hardcoded secrets detected in scanned source files.');
