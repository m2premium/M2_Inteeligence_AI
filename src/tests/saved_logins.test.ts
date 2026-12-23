import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import { createAuthRouter } from '../../server/authSystem.js';

const AUTH_DIR = path.resolve(process.cwd(), 'data/auth');
const AUTH_FILES = ['users.json', 'sessions.json', 'saved_logins.json', 'reset_requests.json'];

function snapshotAuthFiles(): Map<string, string | null> {
  const snap = new Map<string, string | null>();
  for (const name of AUTH_FILES) {
    const file = path.join(AUTH_DIR, name);
    snap.set(name, fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null);
  }
  return snap;
}

function restoreAuthFiles(snap: Map<string, string | null>): void {
  for (const [name, content] of snap.entries()) {
    const file = path.join(AUTH_DIR, name);
    if (content === null) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } else {
      fs.writeFileSync(file, content, 'utf-8');
    }
  }
}

class CookieJar {
  private cookies = new Map<string, { value: string; attrs: string }>();

  public ingest(setCookieHeaders: string[]): void {
    for (const raw of setCookieHeaders) {
      const parts = raw.split(';').map((p) => p.trim());
      const [nameVal, ...rest] = parts;
      const eqIdx = nameVal.indexOf('=');
      if (eqIdx <= 0) continue;
      const name = nameVal.slice(0, eqIdx).trim();
      const val = nameVal.slice(eqIdx + 1).trim();
      const attrs = rest.join('; ');
      if (/Max-Age=0/i.test(attrs) || val === '') {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, { value: val, attrs });
      }
    }
  }

  public header(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v.value}`)
      .join('; ');
  }

  public get(name: string): { value: string; attrs: string } | undefined {
    return this.cookies.get(name);
  }
}

async function runTests(): Promise<void> {
  const backup = snapshotAuthFiles();
  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuthRouter());

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  async function reqJson(
    jar: CookieJar | null,
    method: string,
    route: string,
    body?: unknown,
    extraHeaders: Record<string, string> = {}
  ) {
    const headers: Record<string, string> = {
      'X-Requested-With': 'M2-App',
      ...extraHeaders,
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (jar && jar.header()) headers['Cookie'] = jar.header();

    const res = await fetch(`${baseUrl}${route}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    if (jar && setCookies.length > 0) {
      jar.ingest(setCookies);
    }
    const json = await res.json();
    return { status: res.status, json, setCookies };
  }

  try {
    const jarA = new CookieJar();
    const jarB = new CookieJar();
    const testEmail = `savedtest_${Date.now()}@example.com`;
    const testPwd = 'SecretPass123!';

    // 1. Signup with saveLoginInfo: true creates HttpOnly session + HttpOnly device vault cookies
    const signupRes = await reqJson(jarA, 'POST', '/api/auth/signup', {
      email: testEmail,
      password: testPwd,
      confirmPassword: testPwd,
      rememberMe: true,
      saveLoginInfo: true,
    });
    assert.equal(signupRes.status, 201);
    assert.equal(signupRes.json.success, true);
    assert.equal(signupRes.json.keepSavingLoginInfo, true);
    assert.equal(signupRes.json.savedLogins.length, 1);

    const vaultCookie = jarA.get('m2_device_vault');
    assert.ok(vaultCookie, 'm2_device_vault cookie must be set');
    assert.match(vaultCookie.attrs, /HttpOnly/i, 'm2_device_vault must be HttpOnly');
    const userId = signupRes.json.user.id as string;

    // 2. Unauthenticated third-party browser without vault cookie sees 0 saved logins
    const anonList = await reqJson(jarB, 'GET', '/api/auth/saved-logins');
    assert.equal(anonList.status, 200);
    assert.equal(anonList.json.savedLogins.length, 0);

    // 3. Logout clears m2_auth_session but preserves m2_device_vault for 1-tap return
    const logoutRes = await reqJson(jarA, 'POST', '/api/auth/logout');
    assert.equal(logoutRes.status, 200);
    assert.equal(jarA.get('m2_auth_session'), undefined, 'Session cookie cleared on logout');
    assert.ok(jarA.get('m2_device_vault'), 'Device vault cookie retained on standard logout');

    const postLogoutList = await reqJson(jarA, 'GET', '/api/auth/saved-logins');
    assert.equal(postLogoutList.status, 200);
    assert.equal(postLogoutList.json.savedLogins.length, 1);
    assert.equal(postLogoutList.json.savedLogins[0].userId, userId);

    // 4. Saved login list never exposes password hashes or vault secrets
    const serialized = JSON.stringify(postLogoutList.json);
    assert.equal(serialized.includes('passwordHash'), false);
    assert.equal(serialized.includes('secretHash'), false);

    // 5. Foreign caller without vault cookie cannot 1-tap sign into victim user
    const forgedQuickSignIn = await reqJson(jarB, 'POST', '/api/auth/saved-logins/sign-in', {
      userId,
      rememberMe: true,
    });
    assert.equal(forgedQuickSignIn.status, 401);

    // 6. Cross-origin mutation without X-Requested-With / same-origin header is blocked (403 CSRF)
    const csrfBlocked = await fetch(`${baseUrl}/api/auth/saved-logins/sign-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jarA.header(),
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({ userId, rememberMe: true }),
    });
    assert.equal(csrfBlocked.status, 403);

    // 7. Legitimate 1-tap quick sign-in restores session and increments loginCount
    const quickSignIn = await reqJson(jarA, 'POST', '/api/auth/saved-logins/sign-in', {
      userId,
      rememberMe: true,
    });
    assert.equal(quickSignIn.status, 200);
    assert.equal(quickSignIn.json.authenticated, true);
    assert.equal(quickSignIn.json.savedLogins[0].loginCount, 2);

    // 8. Disabling keepSaving pauses auto-save & removes entry from device vault
    const disablePref = await reqJson(jarA, 'POST', '/api/auth/saved-logins/preference', {
      keepSaving: false,
    });
    assert.equal(disablePref.status, 200);
    assert.equal(disablePref.json.keepSavingEnabled, false);
    assert.equal(disablePref.json.isCurrentSaved, false);
    assert.equal(disablePref.json.savedLogins.length, 0);

    // 9. Re-saving current login via /save-current restores saved entry and keeps saving
    const saveCurrentRes = await reqJson(jarA, 'POST', '/api/auth/saved-logins/save-current');
    assert.equal(saveCurrentRes.status, 200);
    assert.equal(saveCurrentRes.json.keepSavingEnabled, true);
    assert.equal(saveCurrentRes.json.savedLogins.length, 1);

    // 10. Normal login increments saved login count automatically ("keep saving")
    await reqJson(jarA, 'POST', '/api/auth/logout');
    const regularLogin = await reqJson(jarA, 'POST', '/api/auth/login', {
      username: testEmail,
      password: testPwd,
      rememberMe: true,
    });
    assert.equal(regularLogin.status, 200);
    assert.equal(regularLogin.json.keepSavingLoginInfo, true);
    assert.equal(regularLogin.json.savedLogins.length, 1);
    assert.ok(regularLogin.json.savedLogins[0].loginCount >= 2);

    // 11. Logout-all revokes all active sessions AND revokes user across all device vaults
    const logoutAll = await reqJson(jarA, 'POST', '/api/auth/logout-all');
    assert.equal(logoutAll.status, 200);
    const afterLogoutAllList = await reqJson(jarA, 'GET', '/api/auth/saved-logins');
    assert.equal(afterLogoutAllList.json.savedLogins.length, 0);

    console.log('saved_logins.test.ts PASSED all 11 assertions');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    restoreAuthFiles(backup);
  }
}

void runTests();
