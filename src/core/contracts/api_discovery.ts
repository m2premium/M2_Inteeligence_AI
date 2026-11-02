/**
 * M2 Intelligence AI & M2 AI Master
 * Universal API Discovery & Onboarding Layer - Shared Contract
 * 
 * Defines the unified, provider-agnostic lifecycle:
 * API DISCOVERY -> API VERIFICATION -> SECURITY CHECK -> PROVIDER SELECTION
 * -> PERMISSION -> REGISTRATION -> CREDENTIAL SETUP -> TEST -> USE
 * -> MONITOR -> UPDATE/REVERIFY
 */

import type { IEngine } from './engine.js';
import type {
  ApiCategory,
  ApiProtocol,
  ApiAuthMethod,
  ApiEndpointSpec,
  ApiProviderMetadata,
  ApiInvocationRequest,
  ApiInvocationResponse,
} from './api_integration.js';

export type ApiDiscoverySourceType =
  | 'public_directory'
  | 'official_docs'
  | 'authorized_search'
  | 'existing_registry'
  | 'user_spec'
  | 'openapi_swagger'
  | 'machine_readable_catalog';

export type ApiRiskClassification = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ApiPermissionCapability =
  | 'READ'
  | 'WRITE'
  | 'NETWORK'
  | 'DATA_ACCESS'
  | 'DEVICE'
  | 'ADMIN'
  | 'EXPORT'
  | 'EXECUTE';

export type ApiCandidateStatus =
  | 'DISCOVERED'
  | 'VERIFIED'
  | 'VERIFICATION_FAILED'
  | 'SECURITY_BLOCKED'
  | 'APPROVED'
  | 'PERMISSION_DENIED'
  | 'REGISTERED'
  | 'CONFIGURED'
  | 'TESTING'
  | 'TEST_FAILED'
  | 'READY'
  | 'ACTIVE'
  | 'DEGRADED'
  | 'QUARANTINED'
  | 'DISABLED'
  | 'REMOVED';

export interface DiscoveredApiCandidate {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly providerName: string;
  readonly category: ApiCategory;
  readonly baseUrl: string;
  readonly version: string;
  readonly protocol: ApiProtocol;
  readonly authMethods: readonly ApiAuthMethod[];
  readonly requiredCapabilities: readonly string[];
  readonly requiredPermissions: readonly ApiPermissionCapability[];
  readonly endpoints: readonly ApiEndpointSpec[];
  readonly source: ApiDiscoverySourceType;
  readonly sourceUrl?: string;
  readonly documentationUrl?: string;
  readonly openApiSpecRaw?: string;
  readonly openApiSpecParsed?: unknown;
  readonly termsUrl?: string;
  readonly privacyUrl?: string;
  readonly discoveredAt: number;
  readonly status: ApiCandidateStatus;
  readonly isOfficialProvider: boolean;
  readonly trustScore: number; // 0 - 100
  readonly provenanceHash: string;
  readonly statusReason?: string;
}

export interface ApiVerificationReport {
  readonly candidateId: string;
  readonly verified: boolean;
  readonly isOfficialProviderVerified: boolean;
  readonly isDocVerified: boolean;
  readonly isEndpointStructureValid: boolean;
  readonly isVersionValid: boolean;
  readonly isAuthMethodValid: boolean;
  readonly isHttpsEnforced: boolean;
  readonly isAvailable: boolean;
  readonly isDeprecated: boolean;
  readonly isSuspiciousOrInconsistent: boolean;
  readonly sourceComparisonDetails: readonly string[];
  readonly verificationIssues: readonly string[];
  readonly verificationScore: number; // 0-100
  readonly verifiedAt: number;
}

export interface ApiSecurityEvaluation {
  readonly candidateId: string;
  readonly riskLevel: ApiRiskClassification;
  readonly providerAuthenticityConfirmed: boolean;
  readonly domainTrustScore: number; // 0-100
  readonly authenticationMechanismScore: number; // 0-100
  readonly permissionsRequested: readonly ApiPermissionCapability[];
  readonly hasExcessivePermissions: boolean;
  readonly dataRequestedScope: readonly string[];
  readonly dataReturnedScope: readonly string[];
  readonly networkRequirements: readonly string[];
  readonly potentialSecurityRisks: readonly string[];
  readonly privacyImplications: readonly string[];
  readonly knownCompatibilityIssues: readonly string[];
  readonly suspiciousRedirectsDetected: boolean;
  readonly requiresManualAdminApproval: boolean; // true for HIGH and CRITICAL
  readonly approvedForRegistration: boolean;
  readonly securityEvaluationTimestamp: number;
  readonly securityNotes: string;
}

export interface ApiProviderComparisonItem {
  readonly candidateId: string;
  readonly candidateName: string;
  readonly capabilityScore: number; // 0-100
  readonly reliabilityScore: number; // 0-100
  readonly securityScore: number; // 0-100
  readonly availabilityScore: number; // 0-100
  readonly documentationScore: number; // 0-100
  readonly compatibilityScore: number; // 0-100
  readonly latencyMs: number;
  readonly rateLimitRpm: number;
  readonly configuredCost: 'free' | 'freemium' | 'paid';
  readonly dataQualityScore: number; // 0-100
  readonly providerTrustScore: number; // 0-100
  readonly compositeRankScore: number; // 0-100
}

export interface ApiProviderSelectionReport {
  readonly candidatesEvaluated: number;
  readonly comparisonMatrix: readonly ApiProviderComparisonItem[];
  readonly selectedCandidateId: string;
  readonly selectedCandidateName: string;
  readonly selectionRationale: string;
  readonly alternativeCandidateIds: readonly string[];
  readonly selectionTimestamp: number;
}

export interface ApiPermissionRequest {
  readonly candidateId: string;
  readonly callerId: string; // 'm2_ai_master' | 'm2_intelligence_ai' | 'agent'
  readonly capabilities: readonly ApiPermissionCapability[];
  readonly justification: string;
}

export interface ApiPermissionDecision {
  readonly candidateId: string;
  readonly granted: boolean;
  readonly evaluatedBy: 'permissions_policy_engine' | 'security_guard';
  readonly grantedCapabilities: readonly ApiPermissionCapability[];
  readonly deniedCapabilities: readonly ApiPermissionCapability[];
  readonly rationale: string;
  readonly timestamp: number;
}

export interface ApiCredentialConfig {
  readonly authType: 'api_key' | 'oauth2' | 'client_credentials' | 'bearer_token' | 'certificate' | 'none_public';
  readonly secretValue?: string;
  readonly clientId?: string;
  readonly clientSecret?: string;
  readonly tokenEndpoint?: string;
  readonly scopes?: readonly string[];
  readonly headerKeyName?: string;
  readonly queryParamName?: string;
  readonly isUserProvided: boolean;
  readonly verified: boolean;
  readonly maskedDisplay: string;
  readonly storedInVault: boolean;
  readonly configuredAt: number;
}

export type OnboardingTestStepName =
  | 'CONNECTIVITY'
  | 'AUTHENTICATION'
  | 'PERMISSION'
  | 'REQUEST'
  | 'RESPONSE_VALIDATION'
  | 'ERROR_HANDLING'
  | 'RATE_LIMIT'
  | 'SECURITY_VALIDATION'
  | 'FINAL_APPROVAL';

export interface OnboardingTestStepResult {
  readonly step: OnboardingTestStepName;
  readonly passed: boolean;
  readonly latencyMs: number;
  readonly details: string;
  readonly error?: string;
}

export interface ApiOnboardingTestReport {
  readonly candidateId: string;
  readonly totalSteps: number; // 9
  readonly stepsPassed: number;
  readonly passed: boolean;
  readonly stepResults: readonly OnboardingTestStepResult[];
  readonly readinessVerdict: 'READY' | 'REJECTED' | 'REQUIRES_FIXES';
  readonly testedAt: number;
}

export interface ApiReverificationResult {
  readonly providerId: string;
  readonly stillAvailable: boolean;
  readonly versionChanged: boolean;
  readonly previousVersion?: string;
  readonly detectedVersion?: string;
  readonly deprecationDetected: boolean;
  readonly authenticationChanged: boolean;
  readonly securityAlertDetected: boolean;
  readonly quarantined: boolean;
  readonly quarantineReason?: string;
  readonly reverifiedAt: number;
  readonly details: string;
}

export type SharedM2Consumer = 'm2_ai_master' | 'm2_intelligence_ai';

export interface FullOnboardingRequest {
  readonly sourceOrQuery: string;
  readonly intent: string;
  readonly category?: ApiCategory;
  readonly requiredCapabilities?: readonly string[];
  readonly requiredPermissions?: readonly ApiPermissionCapability[];
  readonly consumer: SharedM2Consumer;
  readonly rawSpec?: string;
  readonly providedCredentials?: Partial<ApiCredentialConfig>;
  readonly allowSimulatedTestBench?: boolean;
}

export interface FullOnboardingPipelineResult {
  readonly success: boolean;
  readonly candidate: DiscoveredApiCandidate;
  readonly verificationReport: ApiVerificationReport;
  readonly securityEvaluation: ApiSecurityEvaluation;
  readonly selectionReport?: ApiProviderSelectionReport;
  readonly permissionDecision: ApiPermissionDecision;
  readonly credentialConfigured: boolean;
  readonly testReport?: ApiOnboardingTestReport;
  readonly registeredProvider?: ApiProviderMetadata;
  readonly activeInUniversalEngine: boolean;
  readonly consumer: SharedM2Consumer;
  readonly pipelineLogs: readonly string[];
  readonly errorMessage?: string;
  readonly failureStage?: string;
  readonly timestamp: number;
}

export interface ApiDiscoveryQuery {
  readonly intent: string;
  readonly capability?: string;
  readonly category?: ApiCategory;
  readonly platform?: string;
  readonly preferredProtocol?: ApiProtocol;
  readonly maxRiskAllowed?: ApiRiskClassification;
  readonly maxResults?: number;
}

export interface IUniversalApiDiscoveryEngine extends IEngine {
  discoverCandidates(query: ApiDiscoveryQuery): Promise<readonly DiscoveredApiCandidate[]>;
  discoverFromOpenApiSpec(specContent: string, providerName?: string): Promise<DiscoveredApiCandidate>;
  getCandidate(candidateId: string): DiscoveredApiCandidate | undefined;
  listCandidates(status?: ApiCandidateStatus): readonly DiscoveredApiCandidate[];
  verifyCandidate(candidateId: string): Promise<ApiVerificationReport>;
  performSecurityCheck(candidateId: string): Promise<ApiSecurityEvaluation>;
  selectBestProvider(candidateIds: readonly string[], intent?: string): Promise<ApiProviderSelectionReport>;
  requestPermission(candidateId: string, caller: SharedM2Consumer, requestedPermissions?: readonly ApiPermissionCapability[]): Promise<ApiPermissionDecision>;
  setupCredentials(candidateId: string, config: ApiCredentialConfig): Promise<boolean>;
  runOnboardingTestSuite(candidateId: string): Promise<ApiOnboardingTestReport>;
  registerAndEnableCandidate(candidateId: string): Promise<ApiProviderMetadata>;
  executeFullOnboardingPipeline(request: FullOnboardingRequest): Promise<FullOnboardingPipelineResult>;
  reverifyApi(providerId: string): Promise<ApiReverificationResult>;
  quarantineApi(providerId: string, reason: string): Promise<boolean>;
  unquarantineApi(providerId: string): Promise<boolean>;
  removeCandidate(candidateId: string): boolean;
  getAuditRecords(): readonly unknown[];
}
