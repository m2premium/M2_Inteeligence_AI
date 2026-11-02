/**
 * M2 Intelligence AI - SemVer 2.0.0 Utilities
 * Provides strict parsing, comparison, range resolution, and breaking change detection.
 */

import type { SemanticVersion } from '../contracts/update_upgrade.js';

export class SemVer {
  private static readonly SEMVER_REGEX =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

  public static parse(version: string): SemanticVersion {
    const clean = version.trim().replace(/^v/i, '');
    const match = this.SEMVER_REGEX.exec(clean);
    if (!match) {
      throw new Error(`Invalid SemVer format: "${version}". Expected strict SemVer 2.0.0 string (e.g. 1.2.3, 2.0.0-rc.1).`);
    }

    return {
      major: parseInt(match[1], 10),
      minor: parseInt(match[2], 10),
      patch: parseInt(match[3], 10),
      prerelease: match[4] ?? undefined,
      buildMetadata: match[5] ?? undefined,
      raw: clean,
    };
  }

  public static isValid(version: string): boolean {
    try {
      this.parse(version);
      return true;
    } catch {
      return false;
    }
  }

  public static compare(v1: string | SemanticVersion, v2: string | SemanticVersion): number {
    const s1 = typeof v1 === 'string' ? this.parse(v1) : v1;
    const s2 = typeof v2 === 'string' ? this.parse(v2) : v2;

    if (s1.major !== s2.major) {
      return s1.major > s2.major ? 1 : -1;
    }
    if (s1.minor !== s2.minor) {
      return s1.minor > s2.minor ? 1 : -1;
    }
    if (s1.patch !== s2.patch) {
      return s1.patch > s2.patch ? 1 : -1;
    }

    // Prerelease comparison
    if (!s1.prerelease && s2.prerelease) return 1; // 1.0.0 > 1.0.0-alpha
    if (s1.prerelease && !s2.prerelease) return -1;
    if (s1.prerelease && s2.prerelease) {
      if (s1.prerelease !== s2.prerelease) {
        return s1.prerelease.localeCompare(s2.prerelease);
      }
    }

    return 0;
  }

  public static isBreaking(fromVersion: string, toVersion: string): boolean {
    const from = this.parse(fromVersion);
    const to = this.parse(toVersion);

    // Major bump is always breaking
    if (to.major > from.major) return true;

    // In 0.x.x, minor bump is considered breaking per SemVer convention
    if (from.major === 0 && to.minor > from.minor) return true;

    return false;
  }

  public static satisfiesRange(version: string, range: string): boolean {
    const cleanRange = range.trim();
    if (cleanRange === '*' || cleanRange === '' || cleanRange === 'all') {
      return true;
    }

    const v = this.parse(version);

    // Handle caret ranges: ^1.2.3 (compatible with 1.x.x >= 1.2.3)
    if (cleanRange.startsWith('^')) {
      const base = this.parse(cleanRange.substring(1));
      if (this.compare(v, base) < 0) return false;
      if (base.major > 0) {
        return v.major === base.major;
      } else if (base.minor > 0) {
        return v.major === 0 && v.minor === base.minor;
      } else {
        return v.major === 0 && v.minor === 0 && v.patch === base.patch;
      }
    }

    // Handle tilde ranges: ~1.2.3 (compatible with 1.2.x >= 1.2.3)
    if (cleanRange.startsWith('~')) {
      const base = this.parse(cleanRange.substring(1));
      if (this.compare(v, base) < 0) return false;
      return v.major === base.major && v.minor === base.minor;
    }

    // Handle >=, <=, >, <
    if (cleanRange.startsWith('>=')) {
      const base = this.parse(cleanRange.substring(2));
      return this.compare(v, base) >= 0;
    }
    if (cleanRange.startsWith('<=')) {
      const base = this.parse(cleanRange.substring(2));
      return this.compare(v, base) <= 0;
    }
    if (cleanRange.startsWith('>')) {
      const base = this.parse(cleanRange.substring(1));
      return this.compare(v, base) > 0;
    }
    if (cleanRange.startsWith('<')) {
      const base = this.parse(cleanRange.substring(1));
      return this.compare(v, base) < 0;
    }

    // Exact match
    try {
      const target = this.parse(cleanRange);
      return this.compare(v, target) === 0;
    } catch {
      return false;
    }
  }
}
