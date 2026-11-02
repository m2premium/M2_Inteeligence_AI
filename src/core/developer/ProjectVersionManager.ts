/**
 * Layer 07: Code & Project Version Management Subsystem
 *
 * Manages semantic versioning, version tags, upgrade increments,
 * and immutable release snapshots.
 */

export interface VersionTag {
  readonly version: string;
  readonly tag: string;
  readonly timestamp: number;
  readonly commitHash: string;
  readonly releaseNotes: string;
}

export class ProjectVersionManager {
  private readonly versionHistory: Map<string, VersionTag[]> = new Map();

  public getLatestVersion(projectId: string): string {
    const history = this.versionHistory.get(projectId);
    if (!history || history.length === 0) {
      return '1.0.0';
    }
    return history[history.length - 1].version;
  }

  public recordVersionTag(projectId: string, tag: VersionTag): void {
    const history = this.versionHistory.get(projectId) || [];
    history.push(tag);
    this.versionHistory.set(projectId, history);
  }

  public bumpVersion(currentVersion: string, type: 'major' | 'minor' | 'patch'): string {
    const parts = currentVersion.split('.').map((p) => parseInt(p, 10) || 0);
    while (parts.length < 3) parts.push(0);

    if (type === 'major') {
      parts[0] += 1;
      parts[1] = 0;
      parts[2] = 0;
    } else if (type === 'minor') {
      parts[1] += 1;
      parts[2] = 0;
    } else {
      parts[2] += 1;
    }

    return parts.join('.');
  }

  public getHistory(projectId: string): readonly VersionTag[] {
    return this.versionHistory.get(projectId) || [];
  }
}
