/**
 * M2 Intelligence AI - Phase 19: Security, Privacy & Trust Hardening Contracts
 * Unified definitions for Identity, RBAC, Secrets, Sandboxing, AI Security,
 * Network/SSRF Guards, Data Privacy, and Cryptographic Tamper-Resistant Auditing.
 */

export type PermissionType =
  | 'READ'
  | 'WRITE'
  | 'EXECUTE'
  | 'MODIFY'
  | 'DELETE'
  | 'IMPORT'
  | 'EXPORT'
  | 'NETWORK'
  | 'DEVICE'
  | 'ADMIN'
  | 'DEPLOY'
  | 'INSTALL';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type UserRole = 'guest' | 'user' | 'developer' | 'operator' | 'admin';

export type AuthProviderType = 'google' | 'email' | 'phone' | 'local_session';

export type DataClassification =
  | 'user_private'
  | 'system_core'
  | 'model_generated'
  | 'external_untrusted';

// ============================================================================
// 1. Identity & Authentication
// ============================================================================
export interface UserIdentity {
  readonly id: string;
  readonly username: string;
  readonly email?: string;
  readonly phone?: string;
  readonly role: UserRole;
  readonly provider: AuthProviderType;
  readonly displayName: string;
  readonly avatarUrl?: string;
  readonly createdAt: number;
  readonly lastLoginAt: number;
}

export interface DeviceSession {
  readonly sessionId: string;
  readonly userId: string;
  readonly deviceName: string;
  readonly ipAddress: string;
  readonly userAgent: string;
  readonly createdAt: number;
  lastActiveAt: number;
  readonly expiresAt: number;
  active: boolean;
}

export interface AuthSessionResult {
  readonly success: boolean;
  readonly user?: UserIdentity;
  readonly session?: DeviceSession;
  readonly token?: string;
  readonly error?: string;
}

export interface LoginCredentials {
  readonly provider: AuthProviderType;
  readonly identifier: string; // email, username, phone, or google token
  readonly secret?: string; // password or token
  readonly phoneVerificationCode?: string;
  readonly deviceName?: string;
}

// ============================================================================
// 2. Permissions & Policy
// ============================================================================
export interface HardenedPolicyRule {
  readonly id: string;
  readonly name: string;
  readonly permission: PermissionType;
  readonly resource: string;
  readonly effect: 'permit' | 'deny';
  readonly minRole: UserRole;
  readonly riskLevel: RiskLevel;
  readonly requiresExplicitApproval: boolean;
  readonly description?: string;
}

export interface SecurityApprovalRequest {
  readonly id: string;
  readonly timestamp: number;
  readonly requestedByUserId: string;
  readonly permission: PermissionType;
  readonly resource: string;
  readonly riskLevel: RiskLevel;
  readonly reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  approvedBy?: string;
  approvedAt?: number;
}

export interface HardenedAuthorizationEvaluation {
  readonly permitted: boolean;
  readonly reason: string;
  readonly riskLevel: RiskLevel;
  readonly requiresApproval: boolean;
  readonly approvalId?: string;
  readonly matchedRuleId?: string;
  readonly deniedByDefault: boolean;
}

// ============================================================================
// 3. Secrets & API Security
// ============================================================================
export interface SecretItem {
  readonly id: string;
  readonly name: string;
  readonly category: 'api_key' | 'token' | 'private_key' | 'database_url' | 'webhook_secret';
  readonly keyMasked: string;
  readonly version: number;
  readonly createdAt: number;
  readonly rotatedAt?: number;
  revoked: boolean;
}

export interface SecretRedactionResult {
  readonly originalLength: number;
  readonly redactedText: string;
  readonly secretsFoundCount: number;
  readonly matchedPatterns: string[];
}

// ============================================================================
// 4. File & Application Security
// ============================================================================
export interface FileSecurityInspection {
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly detectedMime: string;
  readonly declaredMime: string;
  readonly isMimeConsistent: boolean;
  readonly isQuarantined: boolean;
  readonly isZipSlipRisk: boolean;
  readonly isDecompressionBombRisk: boolean;
  readonly isExecutableRisk: boolean;
  readonly safeToProcess: boolean;
  readonly reasons: string[];
  readonly sha256: string;
}

export interface PackageSecurityReport {
  readonly packageName: string;
  readonly totalFiles: number;
  readonly totalSizeBytes: number;
  readonly safeFilesCount: number;
  readonly quarantinedFilesCount: number;
  readonly maliciousPathsDetected: string[];
  readonly status: 'verified_safe' | 'warning_quarantine' | 'rejected_critical';
  readonly issues: string[];
}

// ============================================================================
// 5. AI & Agent Security
// ============================================================================
export interface PromptInjectionAnalysis {
  readonly detected: boolean;
  readonly riskScore: number; // 0.0 - 1.0
  readonly flags: string[];
  readonly sanitizedPrompt: string;
  readonly patternsMatched: string[];
}

export interface LoopDetectionCheck {
  readonly loopDetected: boolean;
  readonly callCount: number;
  readonly maxAllowed: number;
  readonly stateFingerprint: string;
  readonly recommendation: 'proceed' | 'throttle' | 'terminate';
}

// ============================================================================
// 6. Data Privacy
// ============================================================================
export interface DataPrivacyAssessment {
  readonly classification: DataClassification;
  readonly containsPii: boolean;
  readonly piiTypesFound: string[];
  readonly minimizedContent: string;
  readonly externalTransmissionPermitted: boolean;
  readonly authorizationRequired: boolean;
}

// ============================================================================
// 7. Network & SSRF Security
// ============================================================================
export interface NetworkSecurityEvaluation {
  readonly allowed: boolean;
  readonly targetUrl: string;
  readonly protocol: string;
  readonly host: string;
  readonly isSsrfRisk: boolean;
  readonly isPrivateRange: boolean;
  readonly isLoopback: boolean;
  readonly isCloudMetadata: boolean;
  readonly reason: string;
  readonly rateLimitPassed: boolean;
}

// ============================================================================
// 8. Audit & Monitoring
// ============================================================================
export interface SecurityAuditEvent {
  readonly id: string;
  readonly index: number;
  readonly timestamp: number;
  readonly actor: {
    readonly userId: string;
    readonly role: UserRole;
    readonly sessionId?: string;
    readonly ip?: string;
  };
  readonly action: string;
  readonly resource: string;
  readonly result: 'permit' | 'deny' | 'quarantined' | 'approved' | 'rejected' | 'sanitized' | 'revoked';
  readonly riskLevel: RiskLevel;
  readonly details: Record<string, unknown>;
  readonly prevHash: string;
  readonly hash: string;
}

export interface AuditVerificationResult {
  readonly totalRecords: number;
  readonly valid: boolean;
  readonly brokenAt?: number;
  readonly headHash: string;
  readonly verifiedAt: number;
}

export interface SuspiciousActivityAlert {
  readonly id: string;
  readonly timestamp: number;
  readonly severity: 'warning' | 'critical';
  readonly pattern:
    | 'brute_force'
    | 'ssrf_attempt'
    | 'path_traversal'
    | 'prompt_injection'
    | 'permission_probe'
    | 'secret_leak_attempt';
  readonly description: string;
  readonly actorId?: string;
}

// ============================================================================
// 9. Security Test Matrix
// ============================================================================
export interface SecurityTestVector {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly description: string;
  passed: boolean;
  durationMs: number;
  details: string;
  readonly riskLevelTested: RiskLevel;
}

export interface SecurityValidationReport {
  readonly timestamp: number;
  readonly totalTests: number;
  readonly passedCount: number;
  readonly failedCount: number;
  readonly overallSuccess: boolean;
  readonly testVectors: SecurityTestVector[];
  readonly summary: string;
}
