/**
 * M2 Intelligence AI - Autonomous Full-Spectrum In-Chat App Builder & Deploy Packager
 * Provides M2 Intelligence AI (under M2 Master command) with the complete runtime environment:
 * Start Architecture -> Developing Architecture -> Module 000 Core Foundation ->
 * Feature Modules -> Environment Config -> Real API & Domain Wiring -> Device-Installable ZIP.
 */

import express, { type Request, type Response } from 'express';
import type { GoogleGenAI } from '@google/genai';
import {
  extractBearerToken,
  verifyMasterSessionToken,
} from './masterAuth.ts';

export type AppPlatformId =
  | 'web_pwa'
  | 'fullstack_react_node'
  | 'android_kotlin'
  | 'flutter_mobile'
  | 'ios_swiftui'
  | 'react_native_expo'
  | 'python_fastapi';

export interface AppBuilderFile {
  path: string;
  language: string;
  category: 'architecture' | 'module_000' | 'module_feature' | 'environment' | 'source' | 'deploy';
  content: string;
}

export interface AppEnvVariable {
  key: string;
  value: string;
  description: string;
  secretPlaceholder?: boolean;
}

export interface AppBuilderProject {
  id: string;
  name: string;
  slug: string;
  platform: AppPlatformId;
  summary: string;
  masterInstructions: string;
  startArchitecture: string;
  developingArchitecture: string;
  module000Summary: string;
  envVariables: AppEnvVariable[];
  files: AppBuilderFile[];
  previewHtml: string;
  deployConfig: {
    domain: string;
    apiBaseUrl: string;
    apiAuthHeader: string;
    deployExplanation: string;
    connected: boolean;
    connectedAt?: number;
  };
  updatedAt: number;
}

const VALID_PLATFORMS = new Set<AppPlatformId>([
  'web_pwa',
  'fullstack_react_node',
  'android_kotlin',
  'flutter_mobile',
  'ios_swiftui',
  'react_native_expo',
  'python_fastapi',
]);

function slugifyAppName(name: string): string {
  const cleaned = (name || 'm2-master-app')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'm2-master-app';
}

function sanitizeRelativeFilePath(rawPath: string): string | null {
  const normalized = (rawPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .trim();
  if (!normalized || normalized.includes('..') || normalized.includes('\0')) return null;
  if (normalized.length > 180) return null;
  return normalized;
}

function normalizeHttpUrl(rawUrl: string, allowEmpty = false): { valid: boolean; value: string; error?: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return allowEmpty
      ? { valid: true, value: '' }
      : { valid: false, value: '', error: 'URL is required.' };
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, value: '', error: 'Only http:// or https:// URLs are allowed.' };
    }
    const cleanHref = parsed.href.replace(/\/+$/, '');
    return { valid: true, value: cleanHref };
  } catch {
    return { valid: false, value: '', error: `Invalid URL format: "${trimmed}".` };
  }
}

function isSafePublicHostForProbe(rawUrl: string): { safe: boolean; reason?: string; parsed?: URL } {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, reason: 'Only HTTP/HTTPS protocols are allowed.' };
    }
    const host = parsed.hostname.toLowerCase().trim();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host === '::1' ||
      host.startsWith('[::1]') ||
      host === '0.0.0.0' ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^(fc|fd|fe80)/i.test(host)
    ) {
      return { safe: false, reason: 'Private or loopback network hosts cannot be probed.' };
    }
    return { safe: true, parsed };
  } catch {
    return { safe: false, reason: 'Invalid URL format.' };
  }
}

function inferLanguageFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
  if (lower.endsWith('.js') || lower.endsWith('.jsx') || lower.endsWith('.mjs')) return 'javascript';
  if (lower.endsWith('.kt') || lower.endsWith('.kts')) return 'kotlin';
  if (lower.endsWith('.dart')) return 'dart';
  if (lower.endsWith('.swift')) return 'swift';
  if (lower.endsWith('.py')) return 'python';
  if (lower.endsWith('.json') || lower.endsWith('.webmanifest')) return 'json';
  if (lower.endsWith('.html')) return 'html';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.md')) return 'markdown';
  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return 'yaml';
  if (lower.endsWith('.xml')) return 'xml';
  if (lower.startsWith('.env')) return 'dotenv';
  return 'text';
}

function inferCategoryFromPath(filePath: string): AppBuilderFile['category'] {
  const lower = filePath.toLowerCase();
  if (lower.startsWith('architecture/')) return 'architecture';
  if (lower.startsWith('modules/000') || lower.includes('module_000') || lower.includes('module000')) return 'module_000';
  if (lower.startsWith('modules/')) return 'module_feature';
  if (lower.startsWith('.env') || lower.includes('env_schema') || lower.includes('environment')) return 'environment';
  if (lower.includes('manifest') || lower.endsWith('sw.js') || lower.includes('install') || lower.includes('deploy')) {
    return 'deploy';
  }
  return 'source';
}

function buildInstallInstructionsMd(params: {
  appName: string;
  slug: string;
  platform: AppPlatformId;
  domain: string;
  apiBaseUrl: string;
  deployExplanation: string;
}): string {
  const { appName, slug, platform, domain, apiBaseUrl, deployExplanation } = params;
  return `# ${appName} — Device Installation & Deployment Guide

- **Package Slug**: \`${slug}\`
- **Target Platform**: \`${platform}\`
- **Production Domain**: ${domain || 'Not yet bound (configure before production)'}
- **Real API Endpoint**: ${apiBaseUrl || 'Not yet bound (configure in .env.production)'}
- **M2 Master Deployment Explanation**: ${deployExplanation || 'Standard production rollout under M2 Master oversight.'}

---

## 1. Architecture Verified Before Packaging
1. **Start Architecture**: \`architecture/START_ARCHITECTURE.md\`
2. **Developing Architecture**: \`architecture/DEVELOPING_ARCHITECTURE.md\`
3. **Module 000 Core Foundation**: \`modules/000_core_foundation/\`
4. **Environment & API Wiring**: \`.env.example\`, \`.env.production\`, \`env_schema.json\`

---

## 2. How to Install on a Device

### Option A — Install Directly as a Device App (PWA on Android, iOS, Windows, macOS)
1. Extract this ZIP archive on your host or upload to your hosting provider mapped to **${domain || 'your-domain.com'}**.
2. Install dependencies & build:
   \`\`\`bash
   npm install
   npm run build
   \`\`\`
   *(For static HTML/PWA mode, serve the root or \`dist/\` folder over HTTPS.)*
3. Open **${domain || 'https://your-domain.com'}** on Android Chrome, iPhone Safari, or Desktop Chrome/Edge.
4. Tap **Install App** (or Chrome menu -> *Add to Home screen* / Safari *Share -> Add to Home Screen*). Because \`public/manifest.webmanifest\` and \`public/sw.js\` are wired cleanly, it installs natively on the device home screen.

### Option B — Platform-Specific Native / Server Build
${
  platform === 'android_kotlin'
    ? `- Open the extracted folder in **Android Studio**, verify \`app/src/main/java/com/m2/${slug.replace(/-/g, '')}/config/EnvironmentConfig.kt\`, and click **Build -> Generate Signed Bundle / APK** to install directly onto your Android phone via USB/APK.`
    : platform === 'flutter_mobile'
    ? `- Run \`flutter pub get && flutter build apk --release\` (Android) or \`flutter build ios --release\` (iOS) after extracting the ZIP.`
    : platform === 'ios_swiftui'
    ? `- Open in **Xcode** on macOS, review \`Sources/Config/Environment.swift\`, select your iPhone target, and tap **Run / Archive**.`
    : platform === 'react_native_expo'
    ? `- Run \`npm install && npx expo prebuild\` and build APK/IPA via \`eas build\` or \`npx expo run:android\`.`
    : platform === 'python_fastapi'
    ? `- Run \`pip install -r requirements.txt && uvicorn app.main:app --host 0.0.0.0 --port 8000\`.`
    : platform === 'fullstack_react_node'
    ? `- Copy \`.env.production\` to \`.env\`, set your private server secrets cleanly on the host, then run \`npm install && npm run build && npm start\`.`
    : `- Run \`npm install && npm run build\` and deploy \`dist/\` to your HTTPS domain (${domain || 'your-domain.com'}).`
}

---

## 3. Environment Safety Rule (M2 Master Security)
- Never commit live private API secrets into \`.env.example\` or client-side source files.
- Always supply live secret tokens via host environment variables or secure backend headers.
`;
}

function buildInteractivePreviewHtml(params: {
  appName: string;
  platform: AppPlatformId;
  summary: string;
  masterInstructions: string;
  domain: string;
  apiBaseUrl: string;
}): string {
  const { appName, platform, summary, masterInstructions, domain } = params;
  const safeName = appName.replace(/[<>&"]/g, '');
  const initial = (safeName.trim().slice(0, 1) || 'A').toUpperCase();
  const rawDesc = (summary || masterInstructions || '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/[<>&"]/g, '')
    .trim();
  const safeTagline = rawDesc && !/^M2[-_ ]CMD/i.test(rawDesc)
    ? rawDesc.slice(0, 140)
    : `${safeName} live application workspace`;
  const safePlatform = platform.replace(/_/g, ' ').toUpperCase();
  const safeDomain = domain ? domain.replace(/[<>&"]/g, '') : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName}</title>
  <style>
    :root { --bg:#f1f5f9; --surface:#ffffff; --surface2:#f8fafc; --border:#e2e8f0; --text:#0f172a; --muted:#64748b; --accent:#0284c7; --soft:#e0f2fe; }
    body.dark { --bg:#0b1120; --surface:#131c2e; --surface2:#0f172a; --border:#243247; --text:#f8fafc; --muted:#94a3b8; --accent:#38bdf8; --soft:rgba(56,189,248,.16); }
    * { box-sizing:border-box; font-family:system-ui,-apple-system,sans-serif; }
    body { margin:0; min-height:100vh; background:var(--bg); color:var(--text); display:flex; flex-direction:column; }
    header { position:sticky; top:0; background:var(--surface); border-bottom:1px solid var(--border); padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:10px; z-index:10; }
    .brand { display:flex; align-items:center; gap:10px; min-width:0; }
    .logo { width:34px; height:34px; border-radius:10px; background:linear-gradient(135deg,#0284c7,#2563eb); color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .btn-pill { border:1px solid var(--border); background:var(--surface2); color:var(--text); border-radius:999px; padding:6px 11px; font-size:11px; font-weight:700; cursor:pointer; }
    main { flex:1; width:100%; max-width:920px; margin:0 auto; padding:16px 16px 80px; display:flex; flex-direction:column; gap:12px; }
    .hero { background:linear-gradient(135deg,#0f172a,#0369a1); color:#fff; border-radius:18px; padding:18px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; }
    .hero h1 { margin:0; font-size:20px; font-weight:800; }
    .hero p { margin:4px 0 0; font-size:12px; opacity:.88; max-width:480px; }
    .hero button { border:0; background:#fff; color:#0f172a; border-radius:12px; padding:9px 14px; font-size:12px; font-weight:800; cursor:pointer; }
    .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:10px; }
    .card { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:14px; }
    .label { font-size:10px; text-transform:uppercase; letter-spacing:.05em; color:var(--muted); font-weight:700; }
    .val { font-size:18px; font-weight:800; margin-top:4px; }
    nav { position:fixed; left:0; right:0; bottom:0; background:var(--surface); border-top:1px solid var(--border); display:grid; grid-template-columns:repeat(3,1fr); padding:6px; gap:4px; }
    nav button { border:0; background:transparent; color:var(--muted); padding:8px 4px; border-radius:10px; font-size:11px; font-weight:700; cursor:pointer; }
    nav button.active { background:var(--soft); color:var(--accent); }
    .hidden { display:none !important; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <div class="logo">${initial}</div>
      <div style="min-width:0;">
        <div style="font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeName}</div>
        <div style="font-size:11px;color:var(--muted);">${safePlatform}${safeDomain ? ` · ${safeDomain}` : ''}</div>
      </div>
    </div>
    <button type="button" class="btn-pill" onclick="toggleTheme()" id="tBtn">Dark</button>
  </header>
  <main>
    <section id="v-home">
      <div class="hero">
        <div>
          <h1>${safeName}</h1>
          <p>${safeTagline}</p>
        </div>
        <button type="button" onclick="addWidget()">+ Add Card</button>
      </div>
      <div class="grid" id="cards" style="margin-top:12px;"></div>
    </section>
    <section id="v-settings" class="hidden">
      <div class="card">
        <div class="label">Appearance</div>
        <div style="margin-top:10px;"><button type="button" class="btn-pill" onclick="toggleTheme()">Toggle Light / Dark</button></div>
      </div>
    </section>
  </main>
  <nav>
    <button type="button" class="active" data-v="home" onclick="go('home')">Home</button>
    <button type="button" data-v="home" onclick="addWidget()">+ New</button>
    <button type="button" data-v="settings" onclick="go('settings')">Settings</button>
  </nav>
  <script>
    var items = [{t:'Overview',v:'Active'},{t:'Workspace',v:'Ready'},{t:'Performance',v:'Fast'}];
    function draw(){
      document.getElementById('cards').innerHTML = items.map(function(x){
        return '<div class="card"><div class="label">'+x.t+'</div><div class="val">'+x.v+'</div></div>';
      }).join('');
    }
    function addWidget(){ items.unshift({t:'Card '+(items.length+1),v:'Live'}); go('home'); draw(); }
    function go(id){
      document.getElementById('v-home').classList.toggle('hidden', id!=='home');
      document.getElementById('v-settings').classList.toggle('hidden', id!=='settings');
      document.querySelectorAll('nav button[data-v]').forEach(function(b){ b.classList.toggle('active', b.getAttribute('data-v')===id); });
    }
    function toggleTheme(){
      document.body.classList.toggle('dark');
      document.getElementById('tBtn').textContent = document.body.classList.contains('dark') ? 'Light' : 'Dark';
    }
    draw();
  </script>
</body>
</html>`;
}

function buildDeterministicScaffold(params: {
  appName: string;
  platform: AppPlatformId;
  instructions: string;
  domain?: string;
  apiBaseUrl?: string;
  apiAuthHeader?: string;
  deployExplanation?: string;
}): AppBuilderProject {
  const cleanName = (params.appName || 'M2 Master App').trim().slice(0, 80) || 'M2 Master App';
  const slug = slugifyAppName(cleanName);
  const platform = VALID_PLATFORMS.has(params.platform) ? params.platform : 'web_pwa';
  const domain = params.domain?.trim() || '';
  const apiBaseUrl = params.apiBaseUrl?.trim() || '';
  const apiAuthHeader = params.apiAuthHeader?.trim() || 'Authorization';
  const deployExplanation = params.deployExplanation?.trim() || '';
  const connected = Boolean(domain && apiBaseUrl);

  const startArchitecture = `# Start Architecture — ${cleanName}

1. **System Vision & Authority**: Built autonomously by M2 Intelligence AI strictly under M2 Master directives.
2. **Target Runtime**: \`${platform}\`
3. **M2 Master Blueprint**:
${params.instructions.trim()}
4. **Foundation Layering**:
   - \`Module 000 (Core Foundation)\`: Environment validation, M2 Master command guard, typed error boundaries, network retry & health registry.
   - \`Module 001+ (Domain Features)\`: User workflows, state store, responsive UI & real API integration.
   - \`Deploy Layer\`: Production domain binding, CORS & PWA device installation manifest + service worker.`;

  const developingArchitecture = `# Developing Architecture — ${cleanName}

## Phase 1: Module 000 Core Bootstrap
- Initialize typed \`EnvironmentConfig\` from \`.env\` / host environment.
- Register \`Module000Registry\` lifecycle hooks (\`boot -> verify -> ready\`).
- Establish safe API transport layer with timeout, structured error handling, and token injection from server/host secrets.

## Phase 2: Feature Modules (001+)
- Implement business flows requested by M2 Master without placeholder stubs.
- Enforce strict separation between public frontend config and server-side API credentials.

## Phase 3: Domain, Real API & Device Packaging
- Bind production domain (${domain || 'to be supplied at deploy'}) & real API endpoint (${apiBaseUrl || 'to be supplied at deploy'}).
- Package complete source + \`manifest.webmanifest\` + \`sw.js\` + \`INSTALL_ON_DEVICE.md\` into \`${slug}-deploy-ready.zip\`.`;

  const module000Summary =
    'Module 000 establishes app identity, strict environment schema loading, lifecycle diagnostics, M2 Master audit metadata, and resilient API base transport.';

  const envVariables: AppEnvVariable[] = [
    {
      key: 'APP_NAME',
      value: cleanName,
      description: 'Official application display title',
    },
    {
      key: 'APP_ENV',
      value: connected ? 'production' : 'development',
      description: 'Active runtime environment stage',
    },
    {
      key: 'APP_DOMAIN',
      value: domain || 'https://your-domain.example.com',
      description: 'Production HTTPS domain where the app is served',
    },
    {
      key: 'REAL_API_BASE_URL',
      value: apiBaseUrl || 'https://api.your-domain.example.com/v1',
      description: 'Real backend REST/GraphQL endpoint connected on deploy',
    },
    {
      key: 'API_AUTH_HEADER',
      value: apiAuthHeader,
      description: 'HTTP header used for authenticated API calls',
    },
    {
      key: 'API_SECRET_TOKEN',
      value: 'SET_IN_SERVER_ENV_ONLY',
      description: 'Never hardcode live secrets in client source or .env.example',
      secretPlaceholder: true,
    },
  ];

  const envExampleContent = envVariables
    .map((v) => `# ${v.description}\n${v.key}=${v.secretPlaceholder ? 'REPLACE_WITH_REAL_SECRET' : v.value}`)
    .join('\n\n');

  const envProdContent = envVariables
    .map((v) => `${v.key}=${v.secretPlaceholder ? 'SET_AT_DEPLOY_HOST' : v.value}`)
    .join('\n');

  const core000Spec = JSON.stringify(
    {
      moduleId: '000',
      name: 'core_foundation',
      appName: cleanName,
      slug,
      platform,
      governedBy: 'M2 Master',
      stages: ['start_architecture', 'developing_architecture', 'module_000', 'feature_modules', 'deploy_zip'],
      environmentKeys: envVariables.map((e) => e.key),
      deployStatus: connected ? 'connected' : 'draft_in_chat',
    },
    null,
    2
  );

  const files: AppBuilderFile[] = [
    {
      path: 'architecture/START_ARCHITECTURE.md',
      language: 'markdown',
      category: 'architecture',
      content: startArchitecture,
    },
    {
      path: 'architecture/DEVELOPING_ARCHITECTURE.md',
      language: 'markdown',
      category: 'architecture',
      content: developingArchitecture,
    },
    {
      path: 'modules/000_core_foundation/core_000_spec.json',
      language: 'json',
      category: 'module_000',
      content: core000Spec,
    },
    {
      path: '.env.example',
      language: 'dotenv',
      category: 'environment',
      content: envExampleContent,
    },
    {
      path: '.env.production',
      language: 'dotenv',
      category: 'environment',
      content: envProdContent,
    },
    {
      path: 'env_schema.json',
      language: 'json',
      category: 'environment',
      content: JSON.stringify(envVariables, null, 2),
    },
  ];

  // Platform-specific Module 000 + Feature Modules + Installable Manifests
  if (platform === 'android_kotlin') {
    const pkg = `com.m2.${slug.replace(/[^a-z0-9]/g, '') || 'app'}`;
    files.push(
      {
        path: 'modules/000_core_foundation/Module000Core.kt',
        language: 'kotlin',
        category: 'module_000',
        content: `package ${pkg}.core

data class EnvironmentConfig(
    val appName: String = "${cleanName}",
    val domain: String = "${domain || 'https://your-domain.example.com'}",
    val apiBaseUrl: String = "${apiBaseUrl || 'https://api.your-domain.example.com/v1'}",
    val authHeader: String = "${apiAuthHeader}"
)

object Module000Core {
    fun boot(config: EnvironmentConfig = EnvironmentConfig()): String {
        return "Module 000 active for \${config.appName} -> \${config.apiBaseUrl}"
    }
}
`,
      },
      {
        path: 'app/src/main/java/MainActivity.kt',
        language: 'kotlin',
        category: 'source',
        content: `package ${pkg}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.*
import androidx.compose.runtime.*
import ${pkg}.core.Module000Core

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val status = Module000Core.boot()
        setContent {
            MaterialTheme {
                Surface {
                    Text(text = "${cleanName} — " + status)
                }
            }
        }
    }
}
`,
      },
      {
        path: 'app/src/main/AndroidManifest.xml',
        language: 'xml',
        category: 'deploy',
        content: `<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${pkg}">
    <uses-permission android:name="android.permission.INTERNET" />
    <application android:label="${cleanName}" android:usesCleartextTraffic="false">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`,
      }
    );
  } else if (platform === 'flutter_mobile') {
    files.push(
      {
        path: 'modules/000_core_foundation/module_000_core.dart',
        language: 'dart',
        category: 'module_000',
        content: `class EnvironmentConfig {
  static const String appName = '${cleanName}';
  static const String domain = '${domain || 'https://your-domain.example.com'}';
  static const String apiBaseUrl = '${apiBaseUrl || 'https://api.your-domain.example.com/v1'}';
}

class Module000Core {
  static String boot() => 'Module 000 Ready: \${EnvironmentConfig.appName} -> \${EnvironmentConfig.apiBaseUrl}';
}
`,
      },
      {
        path: 'lib/main.dart',
        language: 'dart',
        category: 'source',
        content: `import 'package:flutter/material.dart';
import '../modules/000_core_foundation/module_000_core.dart';

void main() {
  runApp(const M2GeneratedApp());
}

class M2GeneratedApp extends StatelessWidget {
  const M2GeneratedApp({super.key});

  @override
  Widget build(BuildContext context) {
    final status = Module000Core.boot();
    return MaterialApp(
      title: EnvironmentConfig.appName,
      home: Scaffold(
        appBar: AppBar(title: const Text(EnvironmentConfig.appName)),
        body: Center(child: Text(status)),
      ),
    );
  }
}
`,
      },
      {
        path: 'pubspec.yaml',
        language: 'yaml',
        category: 'deploy',
        content: `name: ${slug.replace(/-/g, '_')}
description: ${cleanName} generated under M2 Master directives
version: 1.0.0+1
environment:
  sdk: '>=3.4.0 <4.0.0'
dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.2
`,
      }
    );
  } else if (platform === 'ios_swiftui') {
    files.push(
      {
        path: 'modules/000_core_foundation/Module000Core.swift',
        language: 'swift',
        category: 'module_000',
        content: `import Foundation

public struct EnvironmentConfig {
    public static let appName = "${cleanName}"
    public static let domain = "${domain || 'https://your-domain.example.com'}"
    public static let apiBaseUrl = "${apiBaseUrl || 'https://api.your-domain.example.com/v1'}"
}

public enum Module000Core {
    public static func bootStatus() -> String {
        return "Module 000 Ready: \\(EnvironmentConfig.appName) -> \\(EnvironmentConfig.apiBaseUrl)"
    }
}
`,
      },
      {
        path: 'Sources/AppMain.swift',
        language: 'swift',
        category: 'source',
        content: `import SwiftUI

@main
struct M2GeneratedApp: App {
    var body: some Scene {
        WindowGroup {
            VStack(spacing: 12) {
                Text(EnvironmentConfig.appName).font(.headline)
                Text(Module000Core.bootStatus()).font(.caption)
            }
            .padding()
        }
    }
}
`,
      }
    );
  } else if (platform === 'python_fastapi') {
    files.push(
      {
        path: 'modules/__init__.py',
        language: 'python',
        category: 'module_000',
        content: ``,
      },
      {
        path: 'modules/m000_core_foundation/__init__.py',
        language: 'python',
        category: 'module_000',
        content: `from .module_000_core import EnvironmentConfig, boot_module_000\n`,
      },
      {
        path: 'modules/m000_core_foundation/module_000_core.py',
        language: 'python',
        category: 'module_000',
        content: `import os

class EnvironmentConfig:
    APP_NAME = os.getenv("APP_NAME", "${cleanName}")
    APP_DOMAIN = os.getenv("APP_DOMAIN", "${domain || 'https://your-domain.example.com'}")
    REAL_API_BASE_URL = os.getenv("REAL_API_BASE_URL", "${apiBaseUrl || 'https://api.your-domain.example.com/v1'}")

def boot_module_000():
    return {
        "module": "000_core_foundation",
        "app": EnvironmentConfig.APP_NAME,
        "domain": EnvironmentConfig.APP_DOMAIN,
        "apiBaseUrl": EnvironmentConfig.REAL_API_BASE_URL,
        "status": "ready",
    }
`,
      },
      {
        path: 'app/main.py',
        language: 'python',
        category: 'source',
        content: `from fastapi import FastAPI
from modules.m000_core_foundation import EnvironmentConfig, boot_module_000

app = FastAPI(title=EnvironmentConfig.APP_NAME)

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "module000": boot_module_000(),
        "governedBy": "M2 Master",
    }
`,
      },
      {
        path: 'requirements.txt',
        language: 'text',
        category: 'deploy',
        content: `fastapi>=0.115.0\nuvicorn[standard]>=0.30.0\npython-dotenv>=1.0.1\n`,
      }
    );
  } else {
    // Web PWA / Full-Stack React+Node / React Native Expo
    files.push(
      {
        path: 'modules/000_core_foundation/module_000_bootstrap.ts',
        language: 'typescript',
        category: 'module_000',
        content: `export interface Module000Status {
  moduleId: '000';
  appName: string;
  domain: string;
  apiBaseUrl: string;
  bootedAt: string;
}

export const APP_ENVIRONMENT = {
  appName: '${cleanName}',
  appSlug: '${slug}',
  domain: '${domain || ''}',
  apiBaseUrl: '${apiBaseUrl || ''}',
  authHeader: '${apiAuthHeader}',
};

export function bootModule000(): Module000Status {
  return {
    moduleId: '000',
    appName: APP_ENVIRONMENT.appName,
    domain: APP_ENVIRONMENT.domain || window.location.origin,
    apiBaseUrl: APP_ENVIRONMENT.apiBaseUrl || '/api',
    bootedAt: new Date().toISOString(),
  };
}
`,
      },
      {
        path: 'modules/001_domain_features/apiClient.ts',
        language: 'typescript',
        category: 'module_feature',
        content: `import { APP_ENVIRONMENT } from '../000_core_foundation/module_000_bootstrap';

export async function callRealApi<T = unknown>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const base = (APP_ENVIRONMENT.apiBaseUrl || '').replace(/\\/+$/, '');
  const cleanPath = endpoint.startsWith('/') ? endpoint : '/' + endpoint;
  const url = base ? \`\${base}\${cleanPath}\` : cleanPath;

  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(\`API error \${response.status} at \${url}\`);
  }
  return (await response.json()) as T;
}
`,
      },
      {
        path: 'src/App.tsx',
        language: 'typescript',
        category: 'source',
        content: `import React, { useEffect, useState } from 'react';
import { bootModule000, APP_ENVIRONMENT } from '../modules/000_core_foundation/module_000_bootstrap';

export default function App() {
  const [status] = useState(() => bootModule000());

  useEffect(() => {
    document.title = APP_ENVIRONMENT.appName;
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 720, margin: '40px auto', padding: 20 }}>
      <h1>{status.appName}</h1>
      <p>Module {status.moduleId} Core Foundation Active</p>
      <p>Domain: {status.domain}</p>
      <p>API Base URL: {status.apiBaseUrl}</p>
    </main>
  );
}
`,
      },
      {
        path: 'package.json',
        language: 'json',
        category: 'source',
        content: JSON.stringify(
          {
            name: slug,
            version: '1.0.0',
            private: true,
            scripts: {
              dev: platform === 'fullstack_react_node' ? 'tsx server.ts' : 'vite',
              build: 'vite build',
              preview: 'vite preview',
            },
            dependencies: {
              react: '^19.0.0',
              'react-dom': '^19.0.0',
              ...(platform === 'fullstack_react_node' ? { express: '^4.21.0', dotenv: '^16.4.5' } : {}),
            },
            devDependencies: {
              vite: '^6.0.0',
              typescript: '^5.7.0',
            },
          },
          null,
          2
        ),
      }
    );

    if (platform === 'fullstack_react_node') {
      files.push({
        path: 'server.ts',
        language: 'typescript',
        category: 'source',
        content: `import express from 'express';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_DOMAIN = process.env.APP_DOMAIN || '${domain || '*'}';

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: '${cleanName}',
    domain: ALLOWED_DOMAIN,
    realApiBaseUrl: process.env.REAL_API_BASE_URL || '${apiBaseUrl || ''}',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('${cleanName} listening on port', PORT);
});
`,
      });
    }
  }

  // Always include device-installable PWA files + index.html + INSTALL_ON_DEVICE.md
  files.push(
    {
      path: 'public/manifest.webmanifest',
      language: 'json',
      category: 'deploy',
      content: JSON.stringify(
        {
          name: cleanName,
          short_name: cleanName.slice(0, 14),
          description: params.instructions.slice(0, 160),
          start_url: '/',
          scope: '/',
          display: 'standalone',
          background_color: '#dfe4ec',
          theme_color: '#1e293b',
          ...(domain ? { id: domain } : {}),
        },
        null,
        2
      ),
    },
    {
      path: 'public/sw.js',
      language: 'javascript',
      category: 'deploy',
      content: `const CACHE_NAME = '${slug}-v1';
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(['/'])));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request).catch(() => caches.match('/')));
});
`,
    },
    {
      path: 'index.html',
      language: 'html',
      category: 'source',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${cleanName}</title>
  <link rel="manifest" href="/manifest.webmanifest" />
</head>
<body>
  <div id="root"></div>
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
    }
  </script>
  <script type="module" src="/src/App.tsx"></script>
</body>
</html>
`,
    },
    {
      path: 'INSTALL_ON_DEVICE.md',
      language: 'markdown',
      category: 'deploy',
      content: buildInstallInstructionsMd({
        appName: cleanName,
        slug,
        platform,
        domain,
        apiBaseUrl,
        deployExplanation,
      }),
    }
  );

  return {
    id: `proj_${Date.now().toString(36)}`,
    name: cleanName,
    slug,
    platform,
    summary: `Full-spectrum ${platform} project architected from Start Architecture -> Developing Architecture -> Module 000 -> Deployable package under M2 Master command.`,
    masterInstructions: params.instructions.trim(),
    startArchitecture,
    developingArchitecture,
    module000Summary,
    envVariables,
    files,
    previewHtml: buildInteractivePreviewHtml({
      appName: cleanName,
      platform,
      summary: params.instructions.trim(),
      masterInstructions: params.instructions.trim(),
      domain,
      apiBaseUrl,
    }),
    deployConfig: {
      domain,
      apiBaseUrl,
      apiAuthHeader,
      deployExplanation,
      connected,
      connectedAt: connected ? Date.now() : undefined,
    },
    updatedAt: Date.now(),
  };
}

function checkMasterAuthorityIfConfigured(req: Request, res: Response): boolean {
  const token = extractBearerToken(req);
  const check = verifyMasterSessionToken(token);
  if (!check.valid) {
    res.status(401).json({
      success: false,
      code: 'MASTER_AUTH_REQUIRED',
      error: check.reason || 'M2 Master authorization is required before executing or packaging builds.',
    });
    return false;
  }
  return true;
}

export function createAppBuilderRouter(getGeminiClient: () => GoogleGenAI | null): express.Router {
  const router = express.Router();

  // Generate complete Start Architecture -> Developing Architecture -> Module 000 -> Environment -> Feature Code
  router.post('/generate', async (req: Request, res: Response) => {
    if (!checkMasterAuthorityIfConfigured(req, res)) return;

    const rawName = typeof req.body?.appName === 'string' ? req.body.appName.trim() : '';
    const rawPlatform = typeof req.body?.platform === 'string' ? req.body.platform.trim() : 'web_pwa';
    const rawInstructions = typeof req.body?.instructions === 'string' ? req.body.instructions.trim() : '';
    const masterConfirmed = Boolean(req.body?.masterConfirmed);
    const isContinuation = Boolean(req.body?.isContinuation);
    const currentVersion =
      typeof req.body?.version === 'string' && req.body.version.trim() ? req.body.version.trim() : '0.1.0';
    const existingSummary =
      typeof req.body?.existingSummary === 'string' ? req.body.existingSummary.trim().slice(0, 800) : '';
    const existingStartArch =
      typeof req.body?.existingStartArchitecture === 'string'
        ? req.body.existingStartArchitecture.trim().slice(0, 2000)
        : '';
    const existingDevArch =
      typeof req.body?.existingDevelopingArchitecture === 'string'
        ? req.body.existingDevelopingArchitecture.trim().slice(0, 2000)
        : '';
    const existingMod000Summary =
      typeof req.body?.existingModule000Summary === 'string'
        ? req.body.existingModule000Summary.trim().slice(0, 600)
        : '';
    const previousCommands: string[] = Array.isArray(req.body?.previousCommands)
      ? req.body.previousCommands
          .filter((c: unknown): c is string => typeof c === 'string' && c.trim().length > 0)
          .slice(-8)
      : [];

    if (!rawInstructions || rawInstructions.length < 4) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_MASTER_INSTRUCTIONS',
        error: 'M2 Master command instructions are required to architect and generate the app.',
      });
    }

    if (!masterConfirmed) {
      return res.status(403).json({
        success: false,
        code: 'MASTER_COMMAND_UNCONFIRMED',
        error: 'Confirm M2 Master execution permission before M2 builds the app.',
      });
    }

    const platform: AppPlatformId = VALID_PLATFORMS.has(rawPlatform as AppPlatformId)
      ? (rawPlatform as AppPlatformId)
      : 'web_pwa';
    const appName = rawName || 'M2 Custom App';

    const existingFilePaths: string[] = Array.isArray(req.body?.existingFilePaths)
      ? req.body.existingFilePaths
          .filter((p: unknown): p is string => typeof p === 'string')
          .map((p: string) => sanitizeRelativeFilePath(p))
          .filter(Boolean)
          .slice(0, 50)
      : [];
    const preservePathSet = new Set<string>(
      Array.isArray(req.body?.preservePaths)
        ? req.body.preservePaths
            .filter((p: unknown): p is string => typeof p === 'string')
            .map((p: string) => sanitizeRelativeFilePath(p))
            .filter(Boolean)
            .slice(0, 50)
        : []
    );

    const scaffold = buildDeterministicScaffold({
      appName,
      platform,
      instructions: rawInstructions,
    });

    if (isContinuation) {
      if (existingSummary) scaffold.summary = existingSummary;
      if (existingStartArch) scaffold.startArchitecture = existingStartArch;
      if (existingMod000Summary) scaffold.module000Summary = existingMod000Summary;
      if (existingDevArch) {
        scaffold.developingArchitecture = `${existingDevArch}\n\n### Continuation Increment (v${currentVersion})\n- ${rawInstructions.split('\n')[0].slice(0, 180)}`;
      }
      // In continuation mode, avoid overwriting established core foundation files on deterministic fallback
      const continuationSkipPaths = new Set([
        'modules/000_core_foundation/core_000_spec.json',
        'architecture/START_ARCHITECTURE.md',
        'modules/001_domain_features/domain_service.ts',
        '.env.example',
        '.env.production',
      ]);
      scaffold.files = scaffold.files.filter(
        (f) => !continuationSkipPaths.has(f.path) && !preservePathSet.has(f.path)
      );
      const devFile = scaffold.files.find((f) => f.path === 'architecture/DEVELOPING_ARCHITECTURE.md');
      if (devFile) {
        devFile.content = scaffold.developingArchitecture;
      }
    }

    const extractParsedJson = (raw: string): Record<string, unknown> | null => {
      const cleaned = raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      if (!cleaned) return null;
      try {
        return JSON.parse(cleaned) as Record<string, unknown>;
      } catch {
        const startIdx = cleaned.indexOf('{');
        const endIdx = cleaned.lastIndexOf('}');
        if (startIdx >= 0 && endIdx > startIdx) {
          try {
            return JSON.parse(cleaned.slice(startIdx, endIdx + 1)) as Record<string, unknown>;
          } catch {
            return null;
          }
        }
        return null;
      }
    };

    const envPrimary = process.env.GEMINI_PRIMARY_MODEL?.trim();
    const safeEnvModel =
      envPrimary && !/^gemini-(?:1|2)\./i.test(envPrimary) && !/pro-deprecated/i.test(envPrimary)
        ? envPrimary
        : null;
    const modelCandidates = Array.from(
      new Set(
        [safeEnvModel, 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-4-hydrogen'].filter(
          (m): m is string => Boolean(m)
        )
      )
    );

    const ai = getGeminiClient();
    let aiApplied = false;
    let modelUsed: string | null = null;

    if (ai) {
      res.setTimeout?.(120_000);
      const existingContext =
        existingFilePaths.length > 0
          ? `\n- Existing Files (integrate cleanly without duplication): ${existingFilePaths.slice(0, 12).join(', ')}`
          : '';
      const continuationContext = isContinuation
        ? `\n- CONTINUATION MODE (v${currentVersion}): Continue directly from where development stopped.${
            previousCommands.length > 0 ? `\n- Previous CMDs: ${previousCommands.slice(-4).join(' | ')}` : ''
          }${existingSummary ? `\n- App Summary: ${existingSummary.slice(0, 240)}` : ''}`
        : '';

      const prompt = `Build concise, tailored JSON artifacts for "${appName}" (${platform}).${continuationContext}${existingContext}
Instructions: "${rawInstructions.slice(0, 2000)}"

Keep every field clean and compact so output stays fast (no external CDN scripts, no secret keys, no TODO placeholders):
{
  "summary": "1-2 sentence technical overview",
  ${isContinuation ? '' : '"startArchitecture": "concise markdown Start Architecture (under 16 lines)",\n  '}"developingArchitecture": "concise markdown Developing Architecture (under 16 lines)",
  "module000Summary": "1 sentence Module 000 integration note",
  "previewHtml": "compact self-contained single-file HTML/CSS/JS interactive UI demo for this exact request (under 75 lines)",
  "files": [
    { "path": "modules/001_domain_features/<feature>.ts", "content": "working TypeScript implementation (under 50 lines)" }
  ]
}
Include ${isContinuation ? '1 to 2' : '2'} focused domain files in "files". Return ONLY raw valid JSON.`;

      const budgetStartMs = Date.now();
      const totalBudgetMs = 28_000;
      for (const candidateModel of modelCandidates) {
        const remainingMs = totalBudgetMs - (Date.now() - budgetStartMs);
        if (remainingMs < 4000) break;
        const isHydrogen = candidateModel.includes('hydrogen');
        const timeoutMs = Math.min(isHydrogen ? 18000 : 15000, remainingMs);
        const generationConfig = isHydrogen
          ? { thinking_level: 'low' }
          : { thinking_level: 'minimal' };
        try {
          let timeoutId: ReturnType<typeof setTimeout> | undefined;
          const interaction = await Promise.race([
            ai.interactions.create({
              model: candidateModel,
              input: prompt,
              response_format: {
                type: 'text',
                mime_type: 'application/json',
              },
              generation_config: generationConfig as any,
              store: false,
            }),
            new Promise<never>((_, reject) => {
              timeoutId = setTimeout(() => reject(new Error(`App generation timed out (${candidateModel})`)), timeoutMs);
            }),
          ]).finally(() => {
            if (timeoutId) clearTimeout(timeoutId);
          });

          const rawJson = ((interaction as { output_text?: string })?.output_text || '').trim();
          const parsed = rawJson ? (extractParsedJson(rawJson) as {
            summary?: string;
            startArchitecture?: string;
            developingArchitecture?: string;
            module000Summary?: string;
            previewHtml?: string;
            files?: Array<{ path?: string; content?: string }>;
          } | null) : null;

          if (parsed) {
            if (typeof parsed.summary === 'string' && parsed.summary.trim()) {
              scaffold.summary = parsed.summary.trim();
            }
            if (!isContinuation && typeof parsed.startArchitecture === 'string' && parsed.startArchitecture.trim()) {
              scaffold.startArchitecture = parsed.startArchitecture.trim();
              const startFile = scaffold.files.find((f) => f.path === 'architecture/START_ARCHITECTURE.md');
              if (startFile) startFile.content = scaffold.startArchitecture;
            }
            if (typeof parsed.developingArchitecture === 'string' && parsed.developingArchitecture.trim()) {
              scaffold.developingArchitecture = parsed.developingArchitecture.trim();
              const devFile = scaffold.files.find((f) => f.path === 'architecture/DEVELOPING_ARCHITECTURE.md');
              if (devFile) devFile.content = scaffold.developingArchitecture;
            }
            if (typeof parsed.module000Summary === 'string' && parsed.module000Summary.trim()) {
              scaffold.module000Summary = parsed.module000Summary.trim();
            }
            if (typeof parsed.previewHtml === 'string' && /<html|<body|<!doctype/i.test(parsed.previewHtml)) {
              scaffold.previewHtml = parsed.previewHtml;
            }
            if (Array.isArray(parsed.files)) {
              const byPath = new Map(scaffold.files.map((f) => [f.path, f]));
              for (const item of parsed.files.slice(0, 12)) {
                const safePath = sanitizeRelativeFilePath(item.path || '');
                if (!safePath || typeof item.content !== 'string' || !item.content.trim()) continue;
                // Never overwrite safety templates, env files, or explicitly preserved manual files
                if (safePath === '.env.example' || safePath === '.env.production' || preservePathSet.has(safePath)) continue;
                // Skip invalid AI-generated JSON files so they never corrupt the project JSON editor
                if (safePath.toLowerCase().endsWith('.json') || safePath.toLowerCase().endsWith('.webmanifest')) {
                  try {
                    JSON.parse(item.content);
                  } catch {
                    console.warn(`[AppBuilder] Skipping invalid AI-generated JSON file: ${safePath}`);
                    continue;
                  }
                }
                byPath.set(safePath, {
                  path: safePath,
                  language: inferLanguageFromPath(safePath),
                  category: inferCategoryFromPath(safePath),
                  content: item.content,
                });
              }
              scaffold.files = Array.from(byPath.values());
            }
            aiApplied = true;
            modelUsed = candidateModel;
            break;
          }
        } catch (err) {
          console.warn(
            `[AppBuilder] Model ${candidateModel} unavailable or failed, trying fallback:`,
            err instanceof Error ? err.message : err
          );
        }
      }
    }

    return res.json({
      success: true,
      project: scaffold,
      aiApplied,
      modelUsed,
    });
  });

  // Connect Real API + Domain + Deployment Explanation and prepare Device-Installable ZIP bundle
  router.post('/connect-deploy', (req: Request, res: Response) => {
    if (!checkMasterAuthorityIfConfigured(req, res)) return;

    const incomingProject = req.body?.project as Partial<AppBuilderProject> | undefined;
    const rawDomain = typeof req.body?.domain === 'string' ? req.body.domain : '';
    const rawApiUrl = typeof req.body?.apiBaseUrl === 'string' ? req.body.apiBaseUrl : '';
    const rawAuthHeader = typeof req.body?.apiAuthHeader === 'string' ? req.body.apiAuthHeader.trim() : 'Authorization';
    const rawExplanation = typeof req.body?.deployExplanation === 'string' ? req.body.deployExplanation.trim() : '';
    const masterConfirmed = Boolean(req.body?.masterConfirmed);

    if (!masterConfirmed) {
      return res.status(403).json({
        success: false,
        code: 'MASTER_COMMAND_UNCONFIRMED',
        error: 'M2 Master deployment approval is required before connecting production domain/API and packaging the ZIP.',
      });
    }

    const domainCheck = normalizeHttpUrl(rawDomain, false);
    if (!domainCheck.valid) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DOMAIN',
        error: `Domain error: ${domainCheck.error}`,
      });
    }

    const apiCheck = normalizeHttpUrl(rawApiUrl, false);
    if (!apiCheck.valid) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_API_URL',
        error: `Real API URL error: ${apiCheck.error}`,
      });
    }

    const baseProject =
      incomingProject && typeof incomingProject.name === 'string' && Array.isArray(incomingProject.files)
        ? (incomingProject as AppBuilderProject)
        : buildDeterministicScaffold({
            appName: typeof incomingProject?.name === 'string' ? incomingProject.name : 'M2 Master App',
            platform: VALID_PLATFORMS.has(incomingProject?.platform as AppPlatformId)
              ? (incomingProject?.platform as AppPlatformId)
              : 'web_pwa',
            instructions:
              typeof incomingProject?.masterInstructions === 'string' && incomingProject.masterInstructions.trim()
                ? incomingProject.masterInstructions
                : 'Built inside M2 Chat Area Studio under M2 Master command.',
          });

    const slug = slugifyAppName(baseProject.name);
    const updatedEnv = (baseProject.envVariables || []).map((v) => {
      if (v.key === 'APP_ENV') return { ...v, value: 'production' };
      if (v.key === 'APP_DOMAIN') return { ...v, value: domainCheck.value };
      if (v.key === 'REAL_API_BASE_URL') return { ...v, value: apiCheck.value };
      if (v.key === 'API_AUTH_HEADER') return { ...v, value: rawAuthHeader || 'Authorization' };
      return v;
    });

    for (const reqKey of [
      { key: 'APP_DOMAIN', value: domainCheck.value, description: 'Bound production domain' },
      { key: 'REAL_API_BASE_URL', value: apiCheck.value, description: 'Bound real backend API base URL' },
      { key: 'API_AUTH_HEADER', value: rawAuthHeader || 'Authorization', description: 'Auth header key' },
    ]) {
      if (!updatedEnv.some((item) => item.key === reqKey.key)) {
        updatedEnv.push(reqKey);
      }
    }

    const fileMap = new Map<string, AppBuilderFile>();
    for (const file of baseProject.files || []) {
      const safePath = sanitizeRelativeFilePath(file.path);
      if (!safePath) continue;
      fileMap.set(safePath, { ...file, path: safePath });
    }

    fileMap.set('.env.production', {
      path: '.env.production',
      language: 'dotenv',
      category: 'environment',
      content: updatedEnv
        .map((v) => `${v.key}=${v.secretPlaceholder ? 'SET_AT_DEPLOY_HOST' : v.value}`)
        .join('\n'),
    });

    fileMap.set('env_schema.json', {
      path: 'env_schema.json',
      language: 'json',
      category: 'environment',
      content: JSON.stringify(updatedEnv, null, 2),
    });

    fileMap.set('src/config/environment.ts', {
      path: 'src/config/environment.ts',
      language: 'typescript',
      category: 'environment',
      content: `/**
 * Production Environment & Real API Connection (Wired under M2 Master Command)
 * Secret tokens are loaded from server/host environment variables only.
 */
export const PRODUCTION_ENVIRONMENT = {
  appName: ${JSON.stringify(baseProject.name)},
  domain: ${JSON.stringify(domainCheck.value)},
  realApiBaseUrl: ${JSON.stringify(apiCheck.value)},
  apiAuthHeader: ${JSON.stringify(rawAuthHeader || 'Authorization')},
  deployNotes: ${JSON.stringify(rawExplanation || 'Configured in M2 In-Chat App Builder Studio')},
  connectedAt: ${JSON.stringify(new Date().toISOString())},
} as const;
`,
    });

    fileMap.set('DEPLOY_CONNECTION_MANIFEST.json', {
      path: 'DEPLOY_CONNECTION_MANIFEST.json',
      language: 'json',
      category: 'deploy',
      content: JSON.stringify(
        {
          appName: baseProject.name,
          slug,
          platform: baseProject.platform,
          governedBy: 'M2 Master',
          domain: domainCheck.value,
          realApiBaseUrl: apiCheck.value,
          apiAuthHeader: rawAuthHeader || 'Authorization',
          deployExplanation: rawExplanation,
          module000Verified: true,
          installReady: true,
          connectedAt: new Date().toISOString(),
        },
        null,
        2
      ),
    });

    fileMap.set('public/manifest.webmanifest', {
      path: 'public/manifest.webmanifest',
      language: 'json',
      category: 'deploy',
      content: JSON.stringify(
        {
          id: domainCheck.value,
          name: baseProject.name,
          short_name: baseProject.name.slice(0, 14),
          description: rawExplanation || baseProject.summary,
          start_url: '/',
          scope: '/',
          display: 'standalone',
          background_color: '#dfe4ec',
          theme_color: '#0f172a',
        },
        null,
        2
      ),
    });

    fileMap.set('INSTALL_ON_DEVICE.md', {
      path: 'INSTALL_ON_DEVICE.md',
      language: 'markdown',
      category: 'deploy',
      content: buildInstallInstructionsMd({
        appName: baseProject.name,
        slug,
        platform: baseProject.platform,
        domain: domainCheck.value,
        apiBaseUrl: apiCheck.value,
        deployExplanation: rawExplanation,
      }),
    });

    const connectedProject: AppBuilderProject = {
      ...baseProject,
      slug,
      envVariables: updatedEnv,
      files: Array.from(fileMap.values()),
      previewHtml:
        baseProject.previewHtml &&
        /<html|<body|<!doctype/i.test(baseProject.previewHtml) &&
        !/Application Blueprint/i.test(baseProject.previewHtml)
          ? baseProject.previewHtml
          : buildInteractivePreviewHtml({
              appName: baseProject.name,
              platform: baseProject.platform,
              summary: baseProject.masterInstructions || baseProject.summary,
              masterInstructions: baseProject.masterInstructions,
              domain: domainCheck.value,
              apiBaseUrl: apiCheck.value,
            }),
      deployConfig: {
        domain: domainCheck.value,
        apiBaseUrl: apiCheck.value,
        apiAuthHeader: rawAuthHeader || 'Authorization',
        deployExplanation: rawExplanation,
        connected: true,
        connectedAt: Date.now(),
      },
      updatedAt: Date.now(),
    };

    const hasModule000 = connectedProject.files.some(
      (f) => f.category === 'module_000' || f.path.includes('000')
    );
    const hasArchitecture = connectedProject.files.some((f) => f.path.startsWith('architecture/'));
    const hasInstallManifest = connectedProject.files.some(
      (f) => f.path.endsWith('manifest.webmanifest') || f.path === 'INSTALL_ON_DEVICE.md'
    );

    return res.json({
      success: true,
      project: connectedProject,
      verification: {
        architectureComplete: hasArchitecture,
        module000Present: hasModule000,
        domainConfigured: Boolean(connectedProject.deployConfig.domain),
        apiConfigured: Boolean(connectedProject.deployConfig.apiBaseUrl),
        installReady: hasInstallManifest,
        zipFileName: `${slug}-deploy-ready.zip`,
      },
    });
  });

  // Honest Real Deployment Verification (Domain, HTTPS readiness, API reachability probe)
  router.post('/verify-deploy', async (req: Request, res: Response) => {
    if (!checkMasterAuthorityIfConfigured(req, res)) return;

    const rawDomain = typeof req.body?.domain === 'string' ? req.body.domain.trim() : '';
    const rawApiUrl = typeof req.body?.apiBaseUrl === 'string' ? req.body.apiBaseUrl.trim() : '';
    const authHeader = typeof req.body?.authHeader === 'string' ? req.body.authHeader.trim() : 'Authorization';

    const domainCheck = normalizeHttpUrl(rawDomain, false);
    if (!domainCheck.valid) {
      return res.status(400).json({
        success: false,
        verified: false,
        httpsReady: false,
        apiReachable: false,
        error: `Domain error: ${domainCheck.error}`,
      });
    }

    const apiCheck = normalizeHttpUrl(rawApiUrl, false);
    if (!apiCheck.valid) {
      return res.status(400).json({
        success: false,
        verified: false,
        httpsReady: false,
        apiReachable: false,
        error: `API URL error: ${apiCheck.error}`,
      });
    }

    const httpsReady =
      domainCheck.value.startsWith('https://') && apiCheck.value.startsWith('https://');
    const authConfigured = authHeader.length > 0;

    const domainSafety = isSafePublicHostForProbe(domainCheck.value);
    const apiSafety = isSafePublicHostForProbe(apiCheck.value);
    if (!domainSafety.safe || !apiSafety.safe) {
      return res.status(400).json({
        success: false,
        verified: false,
        httpsReady,
        authConfigured,
        apiReachable: false,
        error: apiSafety.reason || domainSafety.reason || 'Host rejected by security policy.',
      });
    }

    let apiReachable = false;
    let statusCode: number | null = null;
    let probeMessage = '';

    try {
      let probeRes = await fetch(apiCheck.value, {
        method: 'HEAD',
        signal: AbortSignal.timeout(4500),
      });
      if (probeRes.status === 405 || probeRes.status === 501) {
        probeRes = await fetch(apiCheck.value, {
          method: 'GET',
          signal: AbortSignal.timeout(4500),
        });
      }
      statusCode = probeRes.status;
      apiReachable = probeRes.status >= 200 && probeRes.status < 500;
      probeMessage = apiReachable
        ? `API responded with HTTP ${probeRes.status}.`
        : `API returned HTTP ${probeRes.status}.`;
    } catch (err) {
      apiReachable = false;
      probeMessage = `Endpoint unreachable (${err instanceof Error ? err.message : 'connection failed'}).`;
    }

    const verified = domainCheck.valid && apiCheck.valid && httpsReady && authConfigured && apiReachable;

    return res.json({
      success: true,
      verified,
      domain: domainCheck.value,
      apiBaseUrl: apiCheck.value,
      httpsReady,
      authConfigured,
      apiReachable,
      statusCode,
      message: verified
        ? `Verified: ${domainCheck.value} & API HTTP ${statusCode} (HTTPS ready).`
        : `${probeMessage}${httpsReady ? '' : ' HTTPS required for production.'}`,
    });
  });

  return router;
}
