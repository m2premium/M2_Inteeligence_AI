/**
 * M2 Intelligence AI — Builder Cloud Project Persistence & Real Build Verifier
 * Provides:
 * - Authenticated, tenant-isolated cloud storage for Development Environment projects
 *   (data/builder_projects/<userHash>.json with atomic writes)
 * - Real esbuild syntax/transform verification, JSON validation, HTML check, and
 *   secret-leak detection for project files (zero fake compiler logs).
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Response } from 'express';
import { transform as esbuildTransform } from 'esbuild';
import { requireAuthenticatedUser, type AuthenticatedRequest } from './authSystem.ts';

const PROJECTS_DIR = path.resolve(process.cwd(), 'data/builder_projects');
const MAX_PROJECTS_PER_USER = 50;
const MAX_PROJECT_BYTES = 5 * 1024 * 1024; // 5 MB

export interface BuildDiagnostic {
  file: string;
  severity: 'error' | 'warning';
  line: number;
  column: number;
  message: string;
}

function hashUserId(userId: string): string {
  return crypto.createHash('sha256').update(`m2-builder:${userId}`).digest('hex').slice(0, 32);
}

export function getUserProjectsFilePath(userId: string): string {
  return path.join(PROJECTS_DIR, `${hashUserId(userId)}.json`);
}

export function readUserCloudProjects(userId: string): Array<Record<string, unknown>> {
  try {
    const file = getUserProjectsFilePath(userId);
    if (!fs.existsSync(file)) return [];
    const raw = fs.readFileSync(file, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUserCloudProjects(userId: string, projects: Array<Record<string, unknown>>): void {
  if (!fs.existsSync(PROJECTS_DIR)) {
    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  }
  const target = getUserProjectsFilePath(userId);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(projects, null, 2), 'utf-8');
  fs.renameSync(tmp, target);
}

export function deleteUserCloudProjects(userId: string): boolean {
  try {
    const target = getUserProjectsFilePath(userId);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

const SECRET_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'Potential hardcoded API key (AIza...)', regex: /AIza[0-9A-Za-z_-]{30,}/ },
  { label: 'Potential hardcoded secret key (sk-...)', regex: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { label: 'Potential hardcoded private key block', regex: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/ },
  { label: 'Potential live payment secret key', regex: /\bsk_live_[0-9A-Za-z]{16,}\b/ },
];

export async function verifyProjectFilesWithEsbuild(
  files: ReadonlyArray<{ path: string; content: string; language?: string }>,
  previewHtml?: string
): Promise<{
  passed: boolean;
  totalFiles: number;
  totalBytes: number;
  errorCount: number;
  warningCount: number;
  checkedAt: string;
  diagnostics: BuildDiagnostic[];
}> {
  const diagnostics: BuildDiagnostic[] = [];
  let totalBytes = 0;

  for (const file of files.slice(0, 120)) {
    const filePath = typeof file?.path === 'string' ? file.path : 'unknown';
    const content = typeof file?.content === 'string' ? file.content : '';
    totalBytes += Buffer.byteLength(content, 'utf-8');

    // Skip environment example placeholders from syntax checking
    if (/(^|\/)\.env(\.|$)/i.test(filePath)) {
      for (const pat of SECRET_PATTERNS) {
        if (pat.regex.test(content)) {
          diagnostics.push({
            file: filePath,
            severity: 'error',
            line: 1,
            column: 1,
            message: `${pat.label} detected in environment file.`,
          });
        }
      }
      continue;
    }

    // Secret leak check across all source files
    for (const pat of SECRET_PATTERNS) {
      if (pat.regex.test(content)) {
        diagnostics.push({
          file: filePath,
          severity: 'error',
          line: 1,
          column: 1,
          message: `${pat.label} detected. Move secrets to server-side environment variables.`,
        });
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.json') {
      try {
        JSON.parse(content);
      } catch (err) {
        diagnostics.push({
          file: filePath,
          severity: 'error',
          line: 1,
          column: 1,
          message: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}`,
        });
      }
      continue;
    }

    if (ext === '.html' || ext === '.htm') {
      if (content.trim().length > 0 && !/<html|<body|<!doctype/i.test(content)) {
        diagnostics.push({
          file: filePath,
          severity: 'warning',
          line: 1,
          column: 1,
          message: 'HTML file is missing a root <html> or <body> tag.',
        });
      }
      continue;
    }

    const loaderMap: Record<string, 'ts' | 'tsx' | 'js' | 'jsx' | 'css'> = {
      '.ts': 'ts',
      '.mts': 'ts',
      '.cts': 'ts',
      '.tsx': 'tsx',
      '.js': 'js',
      '.mjs': 'js',
      '.cjs': 'js',
      '.jsx': 'jsx',
      '.css': 'css',
    };
    const loader = loaderMap[ext];
    if (loader && content.trim().length > 0) {
      try {
        await esbuildTransform(content, {
          loader,
          sourcefile: filePath,
          target: 'es2022',
          logLevel: 'silent',
        });
      } catch (err: any) {
        const errors = Array.isArray(err?.errors) ? err.errors : [];
        if (errors.length > 0) {
          for (const e of errors.slice(0, 5)) {
            diagnostics.push({
              file: filePath,
              severity: 'error',
              line: e?.location?.line || 1,
              column: e?.location?.column || 1,
              message: String(e?.text || 'Syntax/transform error'),
            });
          }
        } else {
          diagnostics.push({
            file: filePath,
            severity: 'error',
            line: 1,
            column: 1,
            message: err instanceof Error ? err.message : 'Compilation failed',
          });
        }
      }
    }
  }

  if (typeof previewHtml === 'string' && previewHtml.trim().length > 0) {
    totalBytes += Buffer.byteLength(previewHtml, 'utf-8');
    if (!/<html|<body|<!doctype/i.test(previewHtml)) {
      diagnostics.push({
        file: 'preview.html',
        severity: 'warning',
        line: 1,
        column: 1,
        message: 'Preview HTML fragment has no <html>/<body> wrapper.',
      });
    }
    for (const pat of SECRET_PATTERNS) {
      if (pat.regex.test(previewHtml)) {
        diagnostics.push({
          file: 'preview.html',
          severity: 'error',
          line: 1,
          column: 1,
          message: `${pat.label} detected in preview HTML.`,
        });
      }
    }
  }

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  return {
    passed: errorCount === 0,
    totalFiles: files.length,
    totalBytes,
    errorCount,
    warningCount,
    checkedAt: new Date().toISOString(),
    diagnostics,
  };
}

export function createBuilderCloudAndVerifyRouter(): express.Router {
  const router = express.Router();

  // List authenticated user's cloud-synced projects
  router.get('/projects', requireAuthenticatedUser, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser?.id;
    if (!userId) return res.status(401).json({ success: false, error: 'Authentication required.' });
    const projects = readUserCloudProjects(userId);
    return res.json({ success: true, projects, count: projects.length });
  });

  // Save/update a single cloud project atomically (tenant-isolated)
  router.put('/projects/:id', requireAuthenticatedUser, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser?.id;
    if (!userId) return res.status(401).json({ success: false, error: 'Authentication required.' });

    const projectId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
    const project = req.body?.project;
    if (!projectId || !project || typeof project !== 'object') {
      return res.status(400).json({ success: false, error: 'Valid project payload required.' });
    }

    const serialized = JSON.stringify(project);
    if (Buffer.byteLength(serialized, 'utf-8') > MAX_PROJECT_BYTES) {
      return res.status(413).json({ success: false, error: 'Project exceeds 5 MB cloud sync limit.' });
    }

    const existing = readUserCloudProjects(userId);
    const nextRecord = {
      ...(project as Record<string, unknown>),
      id: projectId,
      cloudSyncedAt: Date.now(),
    };
    const idx = existing.findIndex((p) => String(p.id || '') === projectId);
    if (idx >= 0) {
      existing[idx] = nextRecord;
    } else {
      if (existing.length >= MAX_PROJECTS_PER_USER) {
        return res.status(400).json({
          success: false,
          error: `Maximum of ${MAX_PROJECTS_PER_USER} cloud-synced projects reached.`,
        });
      }
      existing.unshift(nextRecord);
    }

    writeUserCloudProjects(userId, existing);
    return res.json({ success: true, projectId, syncedAt: nextRecord.cloudSyncedAt });
  });

  // Delete a single cloud project
  router.delete('/projects/:id', requireAuthenticatedUser, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser?.id;
    if (!userId) return res.status(401).json({ success: false, error: 'Authentication required.' });

    const projectId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
    const existing = readUserCloudProjects(userId);
    const filtered = existing.filter((p) => String(p.id || '') !== projectId);
    writeUserCloudProjects(userId, filtered);
    return res.json({ success: true, removed: filtered.length < existing.length });
  });

  // Real esbuild syntax + JSON + HTML + secret verification (works cleanly inside preview/compile stage)
  router.post('/verify-build', async (req, res: Response) => {
    const rawFiles = Array.isArray(req.body?.files) ? req.body.files : [];
    const previewHtml = typeof req.body?.previewHtml === 'string' ? req.body.previewHtml : undefined;

    if (rawFiles.length > 120) {
      return res.status(400).json({ success: false, error: 'Too many files for single verification pass (max 120).' });
    }

    try {
      const report = await verifyProjectFilesWithEsbuild(rawFiles, previewHtml);
      return res.json({ success: true, report });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err instanceof Error ? err.message : 'Build verification failed.',
      });
    }
  });

  return router;
}
