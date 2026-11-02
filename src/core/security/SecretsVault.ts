/**
 * M2 Intelligence AI - Phase 19: Centralized Secrets & API Security Vault
 * Secure isolated credential storage, pattern-based secret redaction for logs,
 * chat, and errors, with full support for credential rotation and revocation.
 */

import type { SecretItem, SecretRedactionResult } from '../contracts/security.js';
import { ExecutionProvenanceTracker } from '../orchestration/ExecutionProvenanceTracker.js';

export class SecretsVault {
  private readonly secrets: Map<string, { raw: string; item: SecretItem }> = new Map();

  // Known pattern signatures for automated detection and redaction
  private readonly secretPatterns: Array<{ name: string; regex: RegExp }> = [
    { name: 'Google API Key', regex: /AIza[0-9A-Za-z-_]{35}/g },
    { name: 'OpenAI/Standard Key', regex: /sk-[a-zA-Z0-9]{20,}/g },
    { name: 'Bearer Token', regex: /Bearer\s+([a-zA-Z0-9\-._~+/]+=*)/gi },
    { name: 'JWT Token', regex: /eyJ[a-zA-Z0-9-_]+\.eyJ[a-zA-Z0-9-_]+\.[a-zA-Z0-9-_]+/g },
    { name: 'Private Key Header', regex: /-----BEGIN [A-Z ]+ PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+ PRIVATE KEY-----/g },
    { name: 'Generic Password Field', regex: /(["']?password["']?\s*[:=]\s*["'])([^"'\r\n]{4,})(["'])/gi },
    { name: 'Database Connection URI', regex: /(postgres|mysql|mongodb|redis):\/\/[^:\s]+:([^@\s]+)@[^\s]+/gi },
    { name: 'API Key Parameter', regex: /(["']?(?:api_key|apiKey|client_secret)["']?\s*[:=]\s*["'])([^"'\r\n]{6,})(["'])/gi },
  ];

  constructor() {
    this.seedDefaultSecrets();
  }

  private seedDefaultSecrets(): void {
    this.storeSecret(
      'gemini-default-key',
      'Google Gemini API System Key',
      'api_key',
      'AIzaSyD-sampleDefaultKeyForInternalTestingPurposes99'
    );
    this.storeSecret(
      'oauth-client-secret',
      'Primary OAuth Provider Secret',
      'webhook_secret',
      'whsec_9934fa12e6849bca7431405eacfe8011'
    );
  }

  public storeSecret(
    id: string,
    name: string,
    category: SecretItem['category'],
    rawSecret: string
  ): SecretItem {
    const trimmed = rawSecret.trim();
    const existing = this.secrets.get(id);
    const version = existing ? existing.item.version + 1 : 1;

    const item: SecretItem = {
      id,
      name,
      category,
      keyMasked: this.maskSecret(trimmed),
      version,
      createdAt: existing ? existing.item.createdAt : Date.now(),
      rotatedAt: existing ? Date.now() : undefined,
      revoked: false,
    };

    this.secrets.set(id, { raw: trimmed, item });
    return { ...item };
  }

  public rotateSecret(id: string, newRawSecret: string): SecretItem | null {
    const existing = this.secrets.get(id);
    if (!existing) return null;
    return this.storeSecret(id, existing.item.name, existing.item.category, newRawSecret);
  }

  public revokeSecret(id: string): boolean {
    const existing = this.secrets.get(id);
    if (!existing) return false;
    existing.item.revoked = true;
    existing.raw = 'REVOKED';
    return true;
  }

  public getRawSecret(id: string): string | null {
    const record = this.secrets.get(id);
    if (!record || record.item.revoked) return null;
    return record.raw;
  }

  public getSecretItem(id: string): SecretItem | null {
    const record = this.secrets.get(id);
    return record ? { ...record.item } : null;
  }

  public listSecrets(): readonly SecretItem[] {
    return Array.from(this.secrets.values()).map((s) => ({ ...s.item }));
  }

  public maskSecret(secret: string): string {
    if (!secret || secret.length <= 6) {
      return '••••••••';
    }
    const prefix = secret.slice(0, 3);
    const suffix = secret.slice(-4);
    return `${prefix}••••••••${suffix}`;
  }

  /**
   * Redacts any secret patterns, stored keys, and sensitive tokens from text, logs, or error stacks.
   */
  public redactSecrets(text: string): SecretRedactionResult {
    if (!text || typeof text !== 'string') {
      return {
        originalLength: 0,
        redactedText: '',
        secretsFoundCount: 0,
        matchedPatterns: [],
      };
    }

    let result = text;
    let foundCount = 0;
    const matchedPatterns: string[] = [];

    // 1. Redact all explicitly registered secrets in vault
    for (const record of this.secrets.values()) {
      if (!record.item.revoked && record.raw.length > 4) {
        if (result.includes(record.raw)) {
          result = result.split(record.raw).join(`[REDACTED_VAULT_SECRET:${record.item.id}]`);
          foundCount++;
          matchedPatterns.push(`vault:${record.item.name}`);
        }
      }
    }

    // 2. Redact through pattern recognition
    for (const { name, regex } of this.secretPatterns) {
      const matches = result.match(regex);
      if (matches && matches.length > 0) {
        foundCount += matches.length;
        matchedPatterns.push(name);
        result = result.replace(regex, (match) => {
          if (name === 'Bearer Token') {
            return 'Bearer [REDACTED_AUTH_TOKEN]';
          }
          if (name === 'Generic Password Field' || name === 'API Key Parameter') {
            return match.replace(/([:=]\s*["'])([^"'\r\n]+)(["'])/, '$1[REDACTED_SECRET]$3');
          }
          if (name === 'Database Connection URI') {
            return match.replace(/:([^@\s]+)@/, ':[REDACTED_PASSWORD]@');
          }
          return `[REDACTED_${name.toUpperCase().replace(/\s+/g, '_')}]`;
        });
      }
    }

    return {
      originalLength: text.length,
      redactedText: result,
      secretsFoundCount: foundCount,
      matchedPatterns: Array.from(new Set(matchedPatterns)),
    };
  }

  public verifyStoredSecretIntegrity(id: string): { valid: boolean; checksum: string } {
    const record = this.secrets.get(id);
    if (!record) return { valid: false, checksum: '' };
    const checksum = ExecutionProvenanceTracker.computeHash(record.raw + record.item.version);
    return { valid: true, checksum };
  }
}
