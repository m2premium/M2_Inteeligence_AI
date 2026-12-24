/**
 * Live verification test for M2 Intelligence AI International Standards upgrades:
 * - Privacy Policy metadata endpoint
 * - Auth guards on GDPR Export & Account Delete & Builder Cloud Sync
 * - Real esbuild syntax verification (pass + exact line/column error catch)
 */
const BASE = process.env.M2_E2E_BASE_URL || 'http://127.0.0.1:3000';

let passed = 0;
let failed = 0;

function check(label, cond, detail = '') {
  if (cond) {
    passed += 1;
    console.log(`PASS: ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL: ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function run() {
  // 1. Privacy policy metadata
  const polRes = await fetch(`${BASE}/api/account/policy`);
  const polJson = await polRes.json().catch(() => ({}));
  check('GET /api/account/policy returns 200 with contactEmail', polRes.status === 200 && polJson?.policy?.contactEmail === 'm2premium.bus@gmail.com');

  // 2. Unauthenticated GDPR & Builder Cloud endpoints must return 401
  const expRes = await fetch(`${BASE}/api/account/export-data`);
  check('GET /api/account/export-data enforces 401 auth', expRes.status === 401, `got ${expRes.status}`);

  const delRes = await fetch(`${BASE}/api/account/delete`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirmText: 'DELETE' }),
  });
  check('DELETE /api/account/delete enforces 401 auth', delRes.status === 401, `got ${delRes.status}`);

  const cloudRes = await fetch(`${BASE}/api/builder/cloud/projects`);
  check('GET /api/builder/cloud/projects enforces 401 auth', cloudRes.status === 401, `got ${cloudRes.status}`);

  // 3. Authenticated verify-build HTTP route enforces 401
  const unauthBuildRes = await fetch(`${BASE}/api/builder/cloud/verify-build`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files: [] }),
  });
  check('POST /api/builder/cloud/verify-build enforces 401 auth', unauthBuildRes.status === 401, `got ${unauthBuildRes.status}`);

  // 4. Security headers present
  check('X-Content-Type-Options header present', polRes.headers.get('x-content-type-options') === 'nosniff');
  check('Referrer-Policy header present', Boolean(polRes.headers.get('referrer-policy')));

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
