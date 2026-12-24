/**
 * M2 Intelligence AI — Global Legal, Privacy & GDPR Compliance API
 * Supports Google Play Store, Apple App Store, and GDPR readiness:
 * - GET /api/account/policy — versioned Privacy Policy & Terms summary
 * - GET /api/account/export-data — authenticated safe JSON data portability export
 * - DELETE /api/account/delete — authenticated account & user data erasure
 */
import fs from 'fs';
import path from 'path';
import express, { type Response } from 'express';
import { requireAuthenticatedUser, type AuthenticatedRequest } from './authSystem.ts';
import { deleteUserCloudProjects, readUserCloudProjects } from './builderCloudAndVerifyApi.ts';

const AUTH_DATA_DIR = path.resolve(process.cwd(), 'data/auth');
const USERS_FILE = path.join(AUTH_DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(AUTH_DATA_DIR, 'sessions.json');
const SAVED_LOGINS_FILE = path.join(AUTH_DATA_DIR, 'saved_logins.json');

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  if (!fs.existsSync(AUTH_DATA_DIR)) {
    fs.mkdirSync(AUTH_DATA_DIR, { recursive: true });
  }
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, filePath);
}

export function createPrivacyComplianceRouter(): express.Router {
  const router = express.Router();

  // Public policy metadata (versioned for auditability)
  router.get('/policy', (_req, res: Response) => {
    return res.json({
      success: true,
      policy: {
        version: '1.0.0',
        effectiveDate: '2026-12-24',
        appName: 'M2 Intelligence AI',
        contactEmail: 'm2premium.bus@gmail.com',
        privacySummary: [
          'Account data, chat history, and cloud-synced app projects are isolated per authenticated user.',
          'Private API keys and signing secrets remain strictly server-side and are never returned to client browsers.',
          'You may export a copy of your account data or permanently delete your account and cloud projects at any time from Settings.',
          'AI prompts are sent to configured model providers over HTTPS solely to generate responses requested by you.',
        ],
        termsSummary: [
          'You retain ownership of original app projects, code, and content you create inside M2 Intelligence AI.',
          'You are responsible for reviewing, testing, and securing any generated code before deploying to production.',
          'Abusive traffic, unauthorized access attempts, or malware generation are strictly prohibited and subject to rate limiting or account suspension.',
          'Service updates and security patches are delivered via the official Update Center with zero silent deletion of user data.',
        ],
      },
    });
  });

  // GDPR Data Portability: Export authenticated user's safe data (never password hashes or tokens)
  router.get('/export-data', requireAuthenticatedUser, (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser;
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const sessions = readJsonArray<Record<string, unknown>>(SESSIONS_FILE)
      .filter((s) => String(s.userId || '') === authUser.id)
      .map((s) => ({
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        userAgent: s.userAgent || null,
      }));

    const builderProjects = readUserCloudProjects(authUser.id);

    const exportBundle = {
      exportedAt: new Date().toISOString(),
      appName: 'M2 Intelligence AI',
      account: {
        id: authUser.id,
        email: authUser.email,
        displayName: authUser.displayName,
        role: authUser.role,
        status: authUser.status,
      },
      activeSessionsCount: sessions.length,
      sessionsMetadata: sessions,
      cloudBuilderProjectsCount: builderProjects.length,
      cloudBuilderProjects: builderProjects,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="m2-intelligence-my-data.json"');
    return res.status(200).send(JSON.stringify(exportBundle, null, 2));
  });

  // GDPR Right to Erasure: Delete authenticated user account & associated cloud data
  router.delete('/delete', requireAuthenticatedUser, (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser;
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const confirmText = String(req.body?.confirmText || '').trim().toUpperCase();
    if (confirmText !== 'DELETE') {
      return res.status(400).json({
        success: false,
        error: 'Confirmation required. Send { confirmText: "DELETE" } to permanently delete this account.',
      });
    }

    const users = readJsonArray<Record<string, unknown>>(USERS_FILE);
    const remainingUsers = users.filter((u) => String(u.id || '') !== authUser.id);

    // Protect against locking out the system by deleting the sole remaining administrator
    const remainingAdmins = remainingUsers.filter((u) => String(u.role || '') === 'admin');
    if (authUser.role === 'admin' && remainingAdmins.length === 0) {
      return res.status(409).json({
        success: false,
        error: 'Cannot delete the sole remaining administrator account. Assign another admin first.',
      });
    }

    if (users.length > 0 && remainingUsers.length < users.length) {
      writeJsonAtomic(USERS_FILE, remainingUsers);
    }

    const sessions = readJsonArray<Record<string, unknown>>(SESSIONS_FILE);
    writeJsonAtomic(
      SESSIONS_FILE,
      sessions.filter((s) => String(s.userId || '') !== authUser.id)
    );

    const savedLogins = readJsonArray<Record<string, unknown>>(SAVED_LOGINS_FILE);
    if (savedLogins.length > 0) {
      writeJsonAtomic(
        SAVED_LOGINS_FILE,
        savedLogins.filter((l) => String(l.userId || '') !== authUser.id)
      );
    }

    const removedProjects = deleteUserCloudProjects(authUser.id);

    return res.json({
      success: true,
      deletedUserId: authUser.id,
      removedCloudProjects: removedProjects,
      message: 'Account and associated cloud data have been permanently deleted.',
    });
  });

  return router;
}
