/**
 * M2 Bundle Size Budget Checker
 * Prevents dependency upgrades from silently bloating JS/CSS production assets.
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.join(process.cwd(), 'dist', 'assets');
// Generous safety ceilings accounting for xlsx/jspdf/recharts/jszip chunks
const MAX_TOTAL_JS_KB = Number(process.env.M2_MAX_JS_KB || 6500);
const MAX_TOTAL_CSS_KB = Number(process.env.M2_MAX_CSS_KB || 500);

if (!fs.existsSync(DIST_DIR)) {
  console.warn('[M2 Bundle Budget] SKIP: dist/assets not found. Run "npm run build" first.');
  process.exit(0);
}

let jsBytes = 0;
let cssBytes = 0;
let maxChunkBytes = 0;
let maxChunkName = '';

for (const name of fs.readdirSync(DIST_DIR)) {
  const full = path.join(DIST_DIR, name);
  const stat = fs.statSync(full);
  if (!stat.isFile()) continue;
  if (name.endsWith('.js')) {
    jsBytes += stat.size;
    if (stat.size > maxChunkBytes) {
      maxChunkBytes = stat.size;
      maxChunkName = name;
    }
  } else if (name.endsWith('.css')) {
    cssBytes += stat.size;
  }
}

const jsKb = Math.round((jsBytes / 1024) * 10) / 10;
const cssKb = Math.round((cssBytes / 1024) * 10) / 10;
const maxChunkKb = Math.round((maxChunkBytes / 1024) * 10) / 10;

console.log(
  `[M2 Bundle Budget] JS: ${jsKb} KB (limit ${MAX_TOTAL_JS_KB} KB) | CSS: ${cssKb} KB (limit ${MAX_TOTAL_CSS_KB} KB) | Largest chunk: ${maxChunkName} (${maxChunkKb} KB)`
);

if (jsKb > MAX_TOTAL_JS_KB || cssKb > MAX_TOTAL_CSS_KB) {
  console.error('[M2 Bundle Budget] FAILED: Production bundle exceeded configured size budget.');
  process.exit(1);
}

console.log('[M2 Bundle Budget] PASSED: Bundle size within budget.');
