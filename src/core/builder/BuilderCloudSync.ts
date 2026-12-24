/**
 * M2 Intelligence AI — Builder Cloud Sync & Real Build Verification Client
 * Reuses AuthClient.getAuthHeaders() cleanly and falls back gracefully when offline or signed out.
 */
import { AuthClient } from '../auth/AuthClient.js';
import type { UnifiedStudioProject } from './UnifiedStudioEngine.js';

export interface RemoteBuildDiagnostic {
  file: string;
  severity: 'error' | 'warning';
  line: number;
  column: number;
  message: string;
}

export interface RemoteBuildReport {
  passed: boolean;
  totalFiles: number;
  totalBytes: number;
  errorCount: number;
  warningCount: number;
  checkedAt: string;
  diagnostics: RemoteBuildDiagnostic[];
}

export class BuilderCloudSync {
  public static async pushProject(project: UnifiedStudioProject): Promise<{ ok: boolean; syncedAt?: number; reason?: string }> {
    const headers = AuthClient.getInstance().getAuthHeaders();
    if (!headers.Authorization) {
      return { ok: false, reason: 'Sign in to enable cloud sync.' };
    }
    try {
      const res = await fetch(`/api/builder/cloud/projects/${encodeURIComponent(project.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({ project }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        return { ok: false, reason: data.error || `HTTP ${res.status}` };
      }
      return { ok: true, syncedAt: data.syncedAt };
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.message : 'Network error' };
    }
  }

  public static async pullProjects(): Promise<{ ok: boolean; projects: UnifiedStudioProject[]; reason?: string }> {
    const headers = AuthClient.getInstance().getAuthHeaders();
    if (!headers.Authorization) {
      return { ok: false, projects: [], reason: 'Sign in to pull cloud projects.' };
    }
    try {
      const res = await fetch('/api/builder/cloud/projects', { headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        return { ok: false, projects: [], reason: data.error || `HTTP ${res.status}` };
      }
      return { ok: true, projects: Array.isArray(data.projects) ? data.projects : [] };
    } catch (err) {
      return { ok: false, projects: [], reason: err instanceof Error ? err.message : 'Network error' };
    }
  }

  public static async verifyProjectBuild(project: UnifiedStudioProject): Promise<{ ok: boolean; report?: RemoteBuildReport; error?: string }> {
    try {
      const headers = AuthClient.getInstance().getAuthHeaders();
      const res = await fetch('/api/builder/cloud/verify-build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          files: project.files.map((f) => ({ path: f.path, content: f.content, language: f.language })),
          previewHtml: project.previewHtml,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        return { ok: false, error: data.error || `HTTP ${res.status}` };
      }
      return { ok: true, report: data.report };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Verification request failed.' };
    }
  }
}
