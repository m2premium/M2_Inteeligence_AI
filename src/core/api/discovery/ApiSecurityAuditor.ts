/**
 * M2 Intelligence AI & M2 AI Master
 * API Security Auditor (Pipeline Stage 3)
 * 
 * In-depth security assessment and risk classification:
 * LOW / MEDIUM / HIGH / CRITICAL
 * HIGH and CRITICAL APIs are strictly blocked from automatic activation
 * and require explicit authorized sign-off.
 */

import type {
  DiscoveredApiCandidate,
  ApiSecurityEvaluation,
  ApiRiskClassification,
  ApiPermissionCapability,
} from '../../contracts/api_discovery.js';

export class ApiSecurityAuditor {
  public evaluate(candidate: DiscoveredApiCandidate): ApiSecurityEvaluation {
    const potentialRisks: string[] = [];
    const privacyImplications: string[] = [];
    const compatibilityIssues: string[] = [];
    let domainTrustScore = candidate.trustScore || 80;
    let authScore = 85;
    let suspiciousRedirects = false;

    // 1. Check Suspicious Redirects / Endpoints
    for (const ep of candidate.endpoints) {
      const lowerPath = ep.path.toLowerCase();
      if (
        lowerPath.includes('admin') ||
        lowerPath.includes('exec') ||
        lowerPath.includes('shell') ||
        lowerPath.includes('eval') ||
        lowerPath.includes('system') ||
        lowerPath.includes('raw_sql')
      ) {
        potentialRisks.push(`Endpoint '${ep.path}' exposes administrative or execution-level system vectors.`);
      }
      if (lowerPath.includes('redirect') || lowerPath.includes('forward')) {
        suspiciousRedirects = true;
        potentialRisks.push(`Endpoint '${ep.path}' contains dynamic redirection parameters.`);
      }
    }

    // 2. Check Permissions & Excessive Permissions
    const permissions = candidate.requiredPermissions || [];
    const hasExcessivePermissions =
      permissions.includes('ADMIN') ||
      permissions.includes('EXECUTE') ||
      (permissions.includes('DEVICE') && candidate.category !== 'custom');

    if (hasExcessivePermissions) {
      potentialRisks.push('Candidate requests high-privilege system permissions (ADMIN / EXECUTE / DEVICE).');
    }

    // 3. Evaluate Authentication Mechanism
    if (candidate.authMethods.includes('none_public')) {
      authScore = 70;
      if (candidate.category === 'finance' || candidate.category === 'cloud_infrastructure') {
        potentialRisks.push('High-value resource category without authenticated credentials barrier.');
      }
    } else if (candidate.authMethods.includes('api_key_query')) {
      authScore = 60;
      potentialRisks.push('Query-parameter authentication transmits API keys in URL query string, risking leakage.');
    } else if (candidate.authMethods.includes('bearer_token') || candidate.authMethods.includes('oauth2')) {
      authScore = 95;
    }

    // 4. Data Requested and Returned Scope
    const dataRequestedScope = [
      candidate.category === 'ai_models' ? 'Context prompts and inference parameters' : 'Query parameters and filters',
      'System telemetry headers (User-Agent, Trace-ID)',
    ];

    const dataReturnedScope = [
      candidate.category === 'finance' ? 'Market equity and currency prices' :
      candidate.category === 'weather' ? 'Atmospheric and temperature telemetry' :
      candidate.category === 'search' ? 'Web snippets and indexed URLs' :
      'JSON structured payload data',
    ];

    // Privacy analysis
    if (candidate.category === 'ai_models') {
      privacyImplications.push('Transmitted user prompts may be retained by model provider subject to their terms.');
    }
    if (candidate.category === 'search') {
      privacyImplications.push('Search queries are transmitted to search engine indices.');
    }

    // Network Requirements
    const networkRequirements = [
      'Outbound HTTPS (Port 443)',
      'TLS 1.3 encryption',
      'Zero local port binding',
    ];

    // Known Compatibility Issues
    if (candidate.protocol === 'WebSocket' && typeof window === 'undefined') {
      compatibilityIssues.push('WebSocket protocols require long-lived bidirectional socket support.');
    }

    // 5. Determine Risk Level
    let riskLevel: ApiRiskClassification = 'LOW';

    if (
      suspiciousRedirects ||
      potentialRisks.some((r) => r.includes('execution-level') || r.includes('shell')) ||
      domainTrustScore < 40
    ) {
      riskLevel = 'CRITICAL';
    } else if (
      hasExcessivePermissions ||
      potentialRisks.length >= 2 ||
      domainTrustScore < 70
    ) {
      riskLevel = 'HIGH';
    } else if (
      candidate.authMethods.includes('api_key_query') ||
      potentialRisks.length === 1 ||
      domainTrustScore < 85
    ) {
      riskLevel = 'MEDIUM';
    } else {
      riskLevel = 'LOW';
    }

    const requiresManualAdminApproval = riskLevel === 'HIGH' || riskLevel === 'CRITICAL';
    const approvedForRegistration = riskLevel === 'LOW' || riskLevel === 'MEDIUM';

    let securityNotes = `Risk classified as ${riskLevel}. `;
    if (requiresManualAdminApproval) {
      securityNotes += 'Automatic activation is blocked. Explicit authorized admin approval required.';
    } else {
      securityNotes += 'Meets automated safety baseline for sandboxed onboarding.';
    }

    return {
      candidateId: candidate.id,
      riskLevel,
      providerAuthenticityConfirmed: domainTrustScore >= 60,
      domainTrustScore,
      authenticationMechanismScore: authScore,
      permissionsRequested: permissions,
      hasExcessivePermissions,
      dataRequestedScope,
      dataReturnedScope,
      networkRequirements,
      potentialSecurityRisks: potentialRisks,
      privacyImplications,
      knownCompatibilityIssues: compatibilityIssues,
      suspiciousRedirectsDetected: suspiciousRedirects,
      requiresManualAdminApproval,
      approvedForRegistration,
      securityEvaluationTimestamp: Date.now(),
      securityNotes,
    };
  }
}
