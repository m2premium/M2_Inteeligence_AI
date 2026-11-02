/**
 * M2 Intelligence AI - Phase 17: Secure Credential Vault
 * Safely stores API credentials in an isolated container.
 * Strictly guarantees keys/tokens are NEVER exposed to the UI, logs, or chat.
 */

import type { SecureCredentialRef } from '../contracts/api_integration.js';

export class CredentialVault {
  private readonly secretStore: Map<string, string> = new Map();
  private readonly credentialMetadata: Map<string, SecureCredentialRef> = new Map();

  public async setCredential(providerId: string, rawSecret: string): Promise<boolean> {
    if (!rawSecret || rawSecret.trim().length === 0) {
      this.secretStore.delete(providerId);
      this.credentialMetadata.delete(providerId);
      return true;
    }

    const trimmed = rawSecret.trim();
    this.secretStore.set(providerId, trimmed);

    // Compute masked representation (e.g. "sk-••••••••a9b2")
    const masked = this.maskSecret(trimmed);
    const keyHash = await this.computeSha256(trimmed);

    this.credentialMetadata.set(providerId, {
      providerId,
      keyMasked: masked,
      keyHash,
      createdAt: Date.now(),
    });

    return true;
  }

  public getSecret(providerId: string): string | undefined {
    return this.secretStore.get(providerId);
  }

  public getMaskedRef(providerId: string): SecureCredentialRef | undefined {
    return this.credentialMetadata.get(providerId);
  }

  public hasCredential(providerId: string): boolean {
    return this.secretStore.has(providerId);
  }

  public removeCredential(providerId: string): boolean {
    this.secretStore.delete(providerId);
    return this.credentialMetadata.delete(providerId);
  }

  private maskSecret(secret: string): string {
    if (secret.length <= 8) {
      return '••••••••';
    }
    const prefix = secret.slice(0, 3);
    const suffix = secret.slice(-4);
    return `${prefix}••••••••${suffix}`;
  }

  private async computeSha256(input: string): Promise<string> {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buffer = new TextEncoder().encode(input);
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    // Simple deterministic fallback hash
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      hash = (hash << 5) - hash + input.charCodeAt(i);
      hash |= 0;
    }
    return `sha256-sim-${Math.abs(hash).toString(16)}`;
  }
}
