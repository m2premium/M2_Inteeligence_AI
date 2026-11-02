/**
 * M2 Intelligence AI - Layer 09: Deployment Log Stream & Secret Masker
 * Buffers structured deployment logs while strictly masking credentials,
 * signing keys, tokens, and authorization secrets.
 */

import type {
  DeploymentLifecycleStage,
  DeploymentLogLevel,
  DeploymentLogLine,
} from '../contracts/deployment.js';

export class DeploymentLogStream {
  private readonly logs: DeploymentLogLine[] = [];
  private readonly maxEntries: number;

  // Patterns to redact
  private static readonly SECRET_PATTERNS: RegExp[] = [
    /password["':\s=]+([^"',;\s]+)/gi,
    /keystore["':\s=]+([^"',;\s]+)/gi,
    /token["':\s=]+([^"',;\s]+)/gi,
    /secret["':\s=]+([^"',;\s]+)/gi,
    /bearer\s+([a-zA-Z0-9_\-\.]+)/gi,
    /PROTECTED_[A-Z0-9_]+/g,
    /keyAlias["':\s=]+([^"',;\s]+)/gi,
  ];

  constructor(maxEntries = 2000) {
    this.maxEntries = maxEntries;
  }

  public log(
    stage: DeploymentLifecycleStage,
    level: DeploymentLogLevel,
    rawMessage: string,
    rawDetails?: Record<string, unknown>
  ): void {
    const maskedMessage = DeploymentLogStream.maskSensitiveData(rawMessage);
    const maskedDetails = rawDetails ? DeploymentLogStream.sanitizeObject(rawDetails) : undefined;

    const entry: DeploymentLogLine = {
      timestamp: Date.now(),
      stage,
      level,
      message: maskedMessage,
      details: maskedDetails,
    };

    this.logs.push(entry);

    if (this.logs.length > this.maxEntries) {
      this.logs.shift();
    }
  }

  public getLogs(): readonly DeploymentLogLine[] {
    return [...this.logs];
  }

  public getLogsByStage(stage: DeploymentLifecycleStage): readonly DeploymentLogLine[] {
    return this.logs.filter((l) => l.stage === stage);
  }

  public clear(): void {
    this.logs.length = 0;
  }

  /**
   * Strictly sanitize any sensitive strings to prevent credential leakage.
   */
  public static maskSensitiveData(input: string): string {
    if (!input) return input;
    let sanitized = input;

    for (const pattern of DeploymentLogStream.SECRET_PATTERNS) {
      sanitized = sanitized.replace(pattern, (match, captured) => {
        if (captured) {
          return match.replace(captured, '***[PROTECTED_CREDENTIAL]***');
        }
        return '***[PROTECTED_CREDENTIAL]***';
      });
    }

    return sanitized;
  }

  private static sanitizeObject(obj: Record<string, unknown>): Record<string, unknown> {
    const clean: Record<string, unknown> = {};

    for (const [k, v] of Object.entries(obj)) {
      const lowerKey = k.toLowerCase();
      if (
        lowerKey.includes('password') ||
        lowerKey.includes('secret') ||
        lowerKey.includes('token') ||
        lowerKey.includes('key') ||
        lowerKey.includes('credential')
      ) {
        clean[k] = '***[PROTECTED_SECRET]***';
      } else if (typeof v === 'string') {
        clean[k] = DeploymentLogStream.maskSensitiveData(v);
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        clean[k] = DeploymentLogStream.sanitizeObject(v as Record<string, unknown>);
      } else {
        clean[k] = v;
      }
    }

    return clean;
  }
}
