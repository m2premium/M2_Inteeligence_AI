/**
 * M2 Intelligence AI - Phase 19: Tamper-Resistant Security Audit Logger
 * Append-only cryptographic SHA-256 hash-chained security log with automated secret redaction,
 * anomaly detection, and tamper verification.
 */

import type {
  AuditVerificationResult,
  RiskLevel,
  SecurityAuditEvent,
  SuspiciousActivityAlert,
  UserRole,
} from '../contracts/security.js';
import { ExecutionProvenanceTracker } from '../orchestration/ExecutionProvenanceTracker.js';
import type { SecretsVault } from './SecretsVault.js';

export class TamperResistantAuditLog {
  private readonly events: SecurityAuditEvent[] = [];
  private readonly alerts: SuspiciousActivityAlert[] = [];
  private lastHash: string = '0000000000000000000000000000000000000000000000000000000000000000';
  private secretsVault?: SecretsVault;

  constructor(secretsVault?: SecretsVault) {
    this.secretsVault = secretsVault;
  }

  public setSecretsVault(vault: SecretsVault): void {
    this.secretsVault = vault;
  }

  /**
   * Appends an immutable, cryptographically chained audit record.
   */
  public logSecurityEvent(
    actor: { userId: string; role: UserRole; sessionId?: string; ip?: string },
    action: string,
    resource: string,
    result: SecurityAuditEvent['result'],
    riskLevel: RiskLevel,
    details: Record<string, unknown> = {}
  ): SecurityAuditEvent {
    const index = this.events.length;
    const timestamp = Date.now();
    const id = `sec-audit-${timestamp}-${index}`;

    // Auto-redact sensitive secrets from details payload
    const sanitizedDetails: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(details)) {
      if (typeof v === 'string' && this.secretsVault) {
        sanitizedDetails[k] = this.secretsVault.redactSecrets(v).redactedText;
      } else {
        sanitizedDetails[k] = v;
      }
    }

    const payload = JSON.stringify({
      index,
      timestamp,
      actor,
      action,
      resource,
      result,
      riskLevel,
      details: sanitizedDetails,
      prevHash: this.lastHash,
    });

    const hash = ExecutionProvenanceTracker.computeHash(payload);

    const event: SecurityAuditEvent = {
      id,
      index,
      timestamp,
      actor,
      action,
      resource,
      result,
      riskLevel,
      details: sanitizedDetails,
      prevHash: this.lastHash,
      hash,
    };

    this.lastHash = hash;
    this.events.push(event);

    // Anomaly / suspicious behavior heuristic check
    this.detectAnomalies(event);

    return event;
  }

  private detectAnomalies(event: SecurityAuditEvent): void {
    // 1. Check for prompt injection detection
    if (event.action.includes('PROMPT_INJECTION')) {
      this.alerts.push({
        id: `alert-${Date.now()}-${this.alerts.length}`,
        timestamp: event.timestamp,
        severity: 'critical',
        pattern: 'prompt_injection',
        description: `Prompt injection attack attempt intercepted on resource '${event.resource}'.`,
        actorId: event.actor.userId,
      });
    }

    // 2. Check for SSRF attempts
    if (event.action.includes('SSRF') || (event.action.includes('NETWORK') && event.result === 'deny')) {
      this.alerts.push({
        id: `alert-${Date.now()}-${this.alerts.length}`,
        timestamp: event.timestamp,
        severity: 'critical',
        pattern: 'ssrf_attempt',
        description: `SSRF traversal attempt blocked: attempted access to '${event.resource}'.`,
        actorId: event.actor.userId,
      });
    }

    // 3. Path Traversal or Zip Slip
    if (event.action.includes('PATH_TRAVERSAL') || event.action.includes('ZIP_SLIP') || event.result === 'quarantined') {
      this.alerts.push({
        id: `alert-${Date.now()}-${this.alerts.length}`,
        timestamp: event.timestamp,
        severity: 'critical',
        pattern: 'path_traversal',
        description: `Malicious archive or path traversal pattern quarantined on '${event.resource}'.`,
        actorId: event.actor.userId,
      });
    }

    // 4. Repeated permission denials (detect permission probing)
    const recentDenials = this.events.slice(-5).filter((e) => e.result === 'deny' && e.actor.userId === event.actor.userId);
    if (recentDenials.length >= 3) {
      this.alerts.push({
        id: `alert-${Date.now()}-${this.alerts.length}`,
        timestamp: event.timestamp,
        severity: 'warning',
        pattern: 'permission_probe',
        description: `Frequent permission denial threshold exceeded for actor '${event.actor.userId}'. Possible authorization probe.`,
        actorId: event.actor.userId,
      });
    }
  }

  /**
   * Verifies the cryptographic integrity of the entire audit chain from genesis to head.
   */
  public verifyIntegrity(): AuditVerificationResult {
    let currentPrev = '0000000000000000000000000000000000000000000000000000000000000000';

    for (let i = 0; i < this.events.length; i++) {
      const e = this.events[i];
      if (e.prevHash !== currentPrev) {
        return {
          totalRecords: this.events.length,
          valid: false,
          brokenAt: i,
          headHash: this.lastHash,
          verifiedAt: Date.now(),
        };
      }

      const expectedPayload = JSON.stringify({
        index: e.index,
        timestamp: e.timestamp,
        actor: e.actor,
        action: e.action,
        resource: e.resource,
        result: e.result,
        riskLevel: e.riskLevel,
        details: e.details,
        prevHash: e.prevHash,
      });

      const computed = ExecutionProvenanceTracker.computeHash(expectedPayload);
      if (computed !== e.hash) {
        return {
          totalRecords: this.events.length,
          valid: false,
          brokenAt: i,
          headHash: this.lastHash,
          verifiedAt: Date.now(),
        };
      }

      currentPrev = e.hash;
    }

    return {
      totalRecords: this.events.length,
      valid: true,
      headHash: this.lastHash,
      verifiedAt: Date.now(),
    };
  }

  public getEvents(limit: number = 50): readonly SecurityAuditEvent[] {
    return this.events.slice(-limit).reverse();
  }

  public getAlerts(): readonly SuspiciousActivityAlert[] {
    return [...this.alerts].reverse();
  }

  public clearAlerts(): void {
    this.alerts.length = 0;
  }
}
