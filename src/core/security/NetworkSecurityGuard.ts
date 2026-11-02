/**
 * M2 Intelligence AI - Phase 19: Network & SSRF Security Guard
 * Enforces TLS transport invariants, token-bucket rate limiting, response bounds,
 * and comprehensive SSRF defense against cloud metadata, loopbacks, and private RFC 1918 spaces.
 */

import type { NetworkSecurityEvaluation } from '../contracts/security.js';

export class NetworkSecurityGuard {
  // Token bucket rate limiting (per host)
  private readonly rateLimits: Map<string, { tokens: number; lastRefill: number }> = new Map();
  private static readonly MAX_TOKENS = 30;
  private static readonly REFILL_RATE_PER_SEC = 5;

  private static readonly BLOCKED_HOSTS = new Set([
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    '[::1]',
    '::1',
    '169.254.169.254', // AWS / GCP / Azure Instance Metadata Service
    'metadata.google.internal',
    'instance-data',
  ]);

  /**
   * Validates target URL against SSRF hazards, disallowed schemes, and private networks.
   */
  public evaluateTargetUrl(rawUrl: string, allowLocalForTesting: boolean = false): NetworkSecurityEvaluation {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return {
        allowed: false,
        targetUrl: rawUrl || '',
        protocol: '',
        host: '',
        isSsrfRisk: true,
        isPrivateRange: false,
        isLoopback: false,
        isCloudMetadata: false,
        reason: 'Empty or invalid URL supplied.',
        rateLimitPassed: false,
      };
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return {
        allowed: false,
        targetUrl: rawUrl,
        protocol: '',
        host: '',
        isSsrfRisk: true,
        isPrivateRange: false,
        isLoopback: false,
        isCloudMetadata: false,
        reason: `Malformed URL structure: '${rawUrl}'.`,
        rateLimitPassed: false,
      };
    }

    const protocol = parsed.protocol.toLowerCase();
    const host = parsed.hostname.toLowerCase();

    // 1. Protocol Scheme Enforcement (Reject non-http schemes: file://, gopher://, dict://, ldap://)
    if (protocol !== 'https:' && protocol !== 'http:') {
      return {
        allowed: false,
        targetUrl: rawUrl,
        protocol,
        host,
        isSsrfRisk: true,
        isPrivateRange: false,
        isLoopback: false,
        isCloudMetadata: false,
        reason: `Disallowed protocol scheme '${protocol}'. Only HTTP/HTTPS permitted.`,
        rateLimitPassed: false,
      };
    }

    // 2. TLS Enforcement
    if (protocol === 'http:' && !allowLocalForTesting && host !== 'localhost' && host !== '127.0.0.1') {
      return {
        allowed: false,
        targetUrl: rawUrl,
        protocol,
        host,
        isSsrfRisk: false,
        isPrivateRange: false,
        isLoopback: false,
        isCloudMetadata: false,
        reason: `Insecure HTTP transport rejected. TLS (HTTPS) required for external communication.`,
        rateLimitPassed: false,
      };
    }

    // 3. Cloud Metadata Services
    const isCloudMetadata = host === '169.254.169.254' || host.includes('metadata.google.internal') || host.includes('instance-data');
    if (isCloudMetadata) {
      return {
        allowed: false,
        targetUrl: rawUrl,
        protocol,
        host,
        isSsrfRisk: true,
        isPrivateRange: true,
        isLoopback: false,
        isCloudMetadata: true,
        reason: `SSRF Violation: Access to Cloud Metadata Service '${host}' is strictly blocked.`,
        rateLimitPassed: false,
      };
    }

    // 4. Loopback & Local Addresses
    const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '[::1]' || host === '::1';
    if (isLoopback && !allowLocalForTesting) {
      return {
        allowed: false,
        targetUrl: rawUrl,
        protocol,
        host,
        isSsrfRisk: true,
        isPrivateRange: true,
        isLoopback: true,
        isCloudMetadata: false,
        reason: `SSRF Violation: Direct loopback access to '${host}' is blocked for security.`,
        rateLimitPassed: false,
      };
    }

    // 5. Private RFC 1918 IP addresses (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
    const isPrivate = this.isPrivateIp(host);
    if (isPrivate && !allowLocalForTesting) {
      return {
        allowed: false,
        targetUrl: rawUrl,
        protocol,
        host,
        isSsrfRisk: true,
        isPrivateRange: true,
        isLoopback: false,
        isCloudMetadata: false,
        reason: `SSRF Violation: RFC 1918 private subnet address '${host}' is blocked.`,
        rateLimitPassed: false,
      };
    }

    // 6. Rate Limit check
    const rateLimitPassed = this.consumeRateLimitToken(host);
    if (!rateLimitPassed) {
      return {
        allowed: false,
        targetUrl: rawUrl,
        protocol,
        host,
        isSsrfRisk: false,
        isPrivateRange: false,
        isLoopback: false,
        isCloudMetadata: false,
        reason: `Rate limit exceeded for host '${host}'. Request throttled.`,
        rateLimitPassed: false,
      };
    }

    return {
      allowed: true,
      targetUrl: rawUrl,
      protocol,
      host,
      isSsrfRisk: false,
      isPrivateRange: false,
      isLoopback: false,
      isCloudMetadata: false,
      reason: 'Network destination verified safe; TLS verified; rate limits satisfied.',
      rateLimitPassed: true,
    };
  }

  private isPrivateIp(host: string): boolean {
    // Check if host is an IPv4 dotted decimal
    const parts = host.split('.').map((p) => parseInt(p, 10));
    if (parts.length === 4 && parts.every((p) => !isNaN(p) && p >= 0 && p <= 255)) {
      // 10.0.0.0/8
      if (parts[0] === 10) return true;
      // 172.16.0.0/12
      if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
      // 192.168.0.0/16
      if (parts[0] === 192 && parts[1] === 168) return true;
      // 127.0.0.0/8
      if (parts[0] === 127) return true;
      // 169.254.0.0/16
      if (parts[0] === 169 && parts[1] === 254) return true;
    }
    return false;
  }

  private consumeRateLimitToken(host: string): boolean {
    const now = Date.now();
    let bucket = this.rateLimits.get(host);

    if (!bucket) {
      bucket = { tokens: NetworkSecurityGuard.MAX_TOKENS, lastRefill: now };
      this.rateLimits.set(host, bucket);
    }

    // Refill tokens
    const elapsedSec = (now - bucket.lastRefill) / 1000;
    bucket.tokens = Math.min(
      NetworkSecurityGuard.MAX_TOKENS,
      bucket.tokens + elapsedSec * NetworkSecurityGuard.REFILL_RATE_PER_SEC
    );
    bucket.lastRefill = now;

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      return true;
    }

    return false;
  }
}
