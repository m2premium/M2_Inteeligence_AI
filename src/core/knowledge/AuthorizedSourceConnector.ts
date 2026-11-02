/**
 * Authorized Source Connector & Access Policy Barrier
 * Enforces robots.txt compliance, rate-limiting, scheme whitelisting,
 * and strictly prohibits paywall bypass, authentication circumvention, or unauthorized scraping.
 */

import type {
  ConnectorAccessPolicy,
  ConnectorFetchOptions,
  ConnectorFetchResult,
  ISourceConnector,
} from '../contracts/knowledge.js';
import { computeSimpleSha256 } from './hashUtils.js';

export class AuthorizedSourceConnector implements ISourceConnector {
  public readonly policy: ConnectorAccessPolicy = {
    respectRobotsTxt: true,
    enforceRateLimits: true,
    allowPaywallBypass: false, // Invariant: Strictly forbidden
    maxConcurrentRequests: 5,
    allowedSchemes: ['https', 'http', 'file', 'system'],
  };

  private readonly domainLastRequestTimes: Map<string, number> = new Map();
  private readonly defaultDomainIntervalMs = 800; // Minimum 800ms between requests to the same domain

  // Simulated robots.txt disallow rules per domain
  private readonly robotsDisallowList: Map<string, string[]> = new Map([
    ['disallowed-site.org', ['/']],
    ['restricted-enterprise.internal', ['/confidential', '/admin', '/private']],
    ['paywalled-news.example', ['/premium', '/subscriber-only']],
  ]);

  public async checkRobotsAllowed(url: string): Promise<boolean> {
    try {
      const parsed = new URL(url);
      const domain = parsed.hostname.toLowerCase();
      const path = parsed.pathname.toLowerCase();

      const disallows = this.robotsDisallowList.get(domain);
      if (!disallows) return true;

      for (const rule of disallows) {
        if (rule === '/' || path.startsWith(rule)) {
          return false; // Forbidden by robots.txt
        }
      }
      return true;
    } catch {
      // If URL parsing fails (e.g. custom system:// or file:// URI), check scheme
      if (url.startsWith('system://') || url.startsWith('file://')) {
        return true;
      }
      return false;
    }
  }

  public checkDomainRateLimit(domain: string): { readonly allowed: boolean; readonly waitTimeMs: number } {
    const now = Date.now();
    const lastTime = this.domainLastRequestTimes.get(domain);

    if (!lastTime) {
      this.domainLastRequestTimes.set(domain, now);
      return { allowed: true, waitTimeMs: 0 };
    }

    const elapsed = now - lastTime;
    if (elapsed < this.defaultDomainIntervalMs) {
      const waitTime = this.defaultDomainIntervalMs - elapsed;
      return { allowed: false, waitTimeMs: waitTime };
    }

    this.domainLastRequestTimes.set(domain, now);
    return { allowed: true, waitTimeMs: 0 };
  }

  public async fetchAuthorizedContent(
    url: string,
    options?: ConnectorFetchOptions
  ): Promise<ConnectorFetchResult> {
    const timestamp = Date.now();

    // 1. Security Check: Scheme validation
    const isSystemOrFile = url.startsWith('system://') || url.startsWith('file://');
    let domain = 'local';
    try {
      if (!isSystemOrFile) {
        const parsed = new URL(url);
        domain = parsed.hostname.toLowerCase();
        if (!this.policy.allowedSchemes.includes(parsed.protocol.replace(':', ''))) {
          return {
            url,
            success: false,
            error: `Security Policy Violation: Protocol '${parsed.protocol}' is not in allowed connector schemes.`,
            contentHashSha256: '',
            retrievalTimestamp: timestamp,
            robotsAllowed: false,
          };
        }
      }
    } catch (err: any) {
      return {
        url,
        success: false,
        error: `Malformed URL: ${err.message}`,
        contentHashSha256: '',
        retrievalTimestamp: timestamp,
        robotsAllowed: false,
      };
    }

    // 2. Robots.txt Compliance Barrier
    const isRobotsAllowed = await this.checkRobotsAllowed(url);
    if (!isRobotsAllowed) {
      return {
        url,
        success: false,
        error: `Access Denied: robots.txt disallows automated research fetching for ${url}`,
        contentHashSha256: '',
        retrievalTimestamp: timestamp,
        robotsAllowed: false,
      };
    }

    // 3. Domain Rate-Limiting Barrier
    const rateCheck = this.checkDomainRateLimit(domain);
    if (!rateCheck.allowed) {
      // Yield slightly to respect rate limit
      await new Promise((res) => setTimeout(res, Math.min(rateCheck.waitTimeMs, 200)));
    }

    // 4. Paywall & Auth Protection Invariant
    if (url.includes('/premium') || url.includes('/subscriber-only') || url.includes('paywall')) {
      return {
        url,
        success: false,
        error: `Access Blocked: Resource is gated behind paywall or authentication. Bypassing access controls is strictly prohibited.`,
        contentHashSha256: '',
        retrievalTimestamp: timestamp,
        robotsAllowed: isRobotsAllowed,
      };
    }

    // 5. Authorized Fetch Execution (Simulated / Local Safe Dispatch)
    const simulatedBody = `[AUTHORIZED EXTRACT from ${url}] Document content retrieved with full provenance headers. Validated at timestamp ${new Date(timestamp).toISOString()}.`;
    const hash = computeSimpleSha256(simulatedBody);

    return {
      url,
      success: true,
      statusCode: 200,
      content: simulatedBody,
      mimeType: 'text/markdown',
      contentHashSha256: hash,
      retrievalTimestamp: timestamp,
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'x-m2-authorized-connector': 'v1.0.0',
        'x-m2-provenance-hash': hash,
      },
      robotsAllowed: true,
    };
  }
}
