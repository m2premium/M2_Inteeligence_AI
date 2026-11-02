/**
 * M2 Intelligence AI - Layer 13: Error, Recovery & Self-Healing Engine Contracts
 * Version 2.0.0
 * Defines the comprehensive error interception, classification, root-cause reasoning,
 * sandbox verification, recovery strategies, module quarantine, and audit contracts.
 */

import type { IEngine } from './engine.js';
import type { ErrorIncident } from './layers.js';

export type ErrorSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export type FailureClassificationType =
  | 'MODULE_FAILURE'
  | 'SHARED_SERVICE_FAILURE'
  | 'ROUTING_FAILURE'
  | 'REGISTRY_FAILURE'
  | 'DEPENDENCY_FAILURE'
  | 'BUILD_FAILURE'
  | 'DEPLOYMENT_FAILURE'
  | 'CONFIGURATION_FAILURE'
  | 'UNKNOWN_FAILURE';

export type SelfHealingLifecycleStage =
  | 'DETECT'
  | 'CLASSIFY'
  | 'COLLECT_CONTEXT'
  | 'ROOT_CAUSE_ANALYSIS'
  | 'RECOVERY_PLAN'
  | 'RISK_PERMISSION_CHECK'
  | 'SANDBOX_TEST'
  | 'APPLY_SAFE_FIX'
  | 'VERIFY'
  | 'HEALTH_CHECK'
  | 'COMPLETE'
  | 'ROLLBACK'
  | 'REPORT';

export type RecoveryExecutionStatus =
  | 'detected'
  | 'diagnosing'
  | 'proposing'
  | 'awaiting_permission'
  | 'backing_up'
  | 'sandbox_testing'
  | 'applying'
  | 'verifying'
  | 'recovered'
  | 'rollback_in_progress'
  | 'rolled_back'
  | 'quarantined'
  | 'failed';

export type RecoveryRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface GlobalErrorEvent {
  readonly id: string;
  readonly timestamp: number;
  readonly sourceEngineId: string;
  readonly componentId: string;
  readonly errorType: string;
  readonly name: string;
  readonly message: string;
  readonly stack?: string;
  readonly severity: ErrorSeverity;
  readonly correlationId?: string;
  readonly context: Record<string, unknown>;
  readonly rawError?: unknown;
}

export interface ErrorClassification {
  readonly anomalyId: string;
  readonly primaryCategory: FailureClassificationType;
  readonly isSharedServiceFailure: boolean;
  readonly failureScope: 'local_component' | 'shared_service' | 'infrastructure_wide';
  readonly suspectedRootCauseId: string;
  readonly impactedComponentIds: readonly string[];
  readonly bypassDependentQuarantine: boolean;
  readonly explanation: string;
}

export interface ErrorContextBundle {
  readonly anomalyId: string;
  readonly timestamp: number;
  readonly engineStates: Record<string, string>;
  readonly recentEvents: readonly GlobalErrorEvent[];
  readonly systemTelemetry: {
    readonly memoryUsageMb: number;
    readonly activeWorkflows: number;
    readonly circuitBreakerTrips: number;
    readonly uptimeSeconds: number;
  };
  readonly dependencyGraphSnapshot?: Record<string, readonly string[]>;
  readonly customDiagnostics?: Record<string, unknown>;
}

export interface RootCauseAnalysisReport {
  readonly anomalyId: string;
  readonly primaryCategory: FailureClassificationType;
  readonly rootCauseComponentId: string;
  readonly causalityChain: readonly {
    readonly stepNumber: number;
    readonly componentId: string;
    readonly event: string;
    readonly reason: string;
  }[];
  readonly affectedComponents: readonly string[];
  readonly blastRadius: 'isolated' | 'localized' | 'cascade' | 'system_wide';
  readonly confidence: number;
  readonly explanation: string;
  readonly neuralInsights?: string;
  readonly recommendedStrategyId?: string;
}

export interface RepairStepResult {
  readonly success: boolean;
  readonly actionSummary: string;
  readonly modifiedResources: readonly string[];
  readonly details: Record<string, unknown>;
}

export interface RecoveryExecutionContext {
  readonly recoveryId: string;
  readonly proposal: RepairProposal;
  readonly classification: ErrorClassification;
  readonly rootCauseReport: RootCauseAnalysisReport;
  readonly contextBundle: ErrorContextBundle;
  readonly backupSnapshot?: PreFixBackupSnapshot;
}

export interface RecoveryStrategy {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: FailureClassificationType;
  readonly riskLevel: RecoveryRiskLevel;
  readonly autoApprovable: boolean;
  readonly requiredPermissions: readonly string[];
  appliesTo(classification: ErrorClassification, report: RootCauseAnalysisReport): boolean;
  executeRepair(context: RecoveryExecutionContext): Promise<RepairStepResult>;
  verifyRepair(context: RecoveryExecutionContext): Promise<boolean>;
  rollbackRepair(context: RecoveryExecutionContext): Promise<boolean>;
}

export interface RepairProposal {
  readonly proposalId: string;
  readonly anomalyId: string;
  readonly strategyId: string;
  readonly title: string;
  readonly description: string;
  readonly riskLevel: RecoveryRiskLevel;
  readonly targetComponentId: string;
  readonly requiresExplicitPermission: boolean;
  readonly requiredPermissions: readonly string[];
  readonly compensationRollbackPlan: string;
  readonly sandboxRequired: boolean;
  readonly createdTimestamp: number;
}

export interface SandboxTestReport {
  readonly testId: string;
  readonly proposalId: string;
  readonly sandboxPassed: boolean;
  readonly verifiedInvariants: readonly string[];
  readonly regressionsDetected: readonly string[];
  readonly executionTimeMs: number;
  readonly details: Record<string, unknown>;
}

export interface PreFixBackupSnapshot {
  readonly backupId: string;
  readonly anomalyId: string;
  readonly timestamp: number;
  readonly targetComponentId: string;
  readonly stateSnapshot: Record<string, unknown>;
  readonly snapshotHash: string;
}

export interface RecoveryExecutionResult {
  readonly recoveryId: string;
  readonly proposalId: string;
  readonly anomalyId: string;
  readonly targetComponentId: string;
  readonly status: RecoveryExecutionStatus;
  readonly success: boolean;
  readonly appliedChanges: readonly string[];
  readonly backupId?: string;
  readonly rollbackExecuted: boolean;
  readonly sandboxTestPassed: boolean;
  readonly verificationPassed: boolean;
  readonly postHealthCheckPassed: boolean;
  readonly stagesExecuted: readonly {
    readonly stage: SelfHealingLifecycleStage;
    readonly durationMs: number;
    readonly success: boolean;
    readonly note?: string;
  }[];
  readonly durationMs: number;
  readonly failureReason?: string;
  readonly diagnosticsReport: Record<string, unknown>;
}

export interface ModuleQuarantineRecord {
  readonly componentId: string;
  readonly failureCategory: FailureClassificationType;
  readonly isSharedServiceFailure: boolean;
  readonly isolatedAt: number;
  readonly isolationReason: string;
  readonly bypassDependentQuarantine: boolean;
  readonly status: 'quarantined' | 'released';
  readonly releasedAt?: number;
}

export interface ErrorRecoveryAuditRecord {
  readonly id: string;
  readonly timestamp: number;
  readonly anomalyId: string;
  readonly stage: SelfHealingLifecycleStage;
  readonly action: string;
  readonly actor: string;
  readonly status: 'SUCCESS' | 'WARNING' | 'FAILURE' | 'INFO';
  readonly componentId: string;
  readonly details: Record<string, unknown>;
  readonly rollingHash: string;
}

export interface ErrorRecoveryAuditVerification {
  readonly valid: boolean;
  readonly recordCount: number;
  readonly headHash: string;
  readonly brokenIndex?: number;
}

export interface VersionCompatibilityMetadata {
  readonly schemaVersion: string;
  readonly engineVersion: string;
  readonly minCompatibleSystemVersion: string;
  readonly supportedMigrations: readonly string[];
}

export interface ErrorRecoverySystemHealthOverview {
  readonly engineStatus: string;
  readonly totalIncidents: number;
  readonly activeQuarantines: number;
  readonly openCircuitBreakers: readonly string[];
  readonly auditChainValid: boolean;
  readonly auditHeadHash: string;
  readonly recoverySuccessRate: number;
}

export interface IErrorRecoveryEngineV2 extends IEngine {
  // Layer 13 v1 Backward Compatibility
  recordError(engineId: string, error: Error, severity?: ErrorIncident['severity']): Promise<ErrorIncident>;
  attemptSelfHealing(engineId: string): Promise<boolean>;
  getRecentIncidents(): readonly ErrorIncident[];
  getCircuitBreakerState(engineId: string): 'closed' | 'open' | 'half_open';

  // Layer 13 Phase 12 Extended APIs
  captureError(
    eventOrError: Partial<GlobalErrorEvent> | Error,
    sourceEngineId?: string,
    severity?: ErrorSeverity
  ): Promise<GlobalErrorEvent>;
  classifyFailure(anomalyId: string): Promise<ErrorClassification>;
  collectContext(anomalyId: string): Promise<ErrorContextBundle>;
  analyzeRootCause(anomalyId: string): Promise<RootCauseAnalysisReport>;
  generateRepairProposal(anomalyId: string): Promise<RepairProposal>;
  runSandboxTest(proposalId: string): Promise<SandboxTestReport>;
  executeSelfHealing(
    anomalyId: string,
    options?: { autoApproveTrusted?: boolean; operatorId?: string }
  ): Promise<RecoveryExecutionResult>;
  quarantineModule(componentId: string, reason: string, isSharedService?: boolean): Promise<ModuleQuarantineRecord>;
  releaseQuarantinedModule(componentId: string): Promise<boolean>;
  getQuarantinedModules(): readonly ModuleQuarantineRecord[];
  getAuditRecords(): readonly ErrorRecoveryAuditRecord[];
  verifyAuditIntegrity(): ErrorRecoveryAuditVerification;
  getSystemHealthOverview(): Promise<ErrorRecoverySystemHealthOverview>;
  resetCircuitBreaker(engineId: string): void;
  getVersionMetadata(): VersionCompatibilityMetadata;
}
