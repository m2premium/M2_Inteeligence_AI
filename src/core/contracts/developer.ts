/**
 * M2 Intelligence AI - Layer 07: Developer & App Engineering Contracts (Phase 7)
 *
 * Defines contracts for inspecting, analyzing, developing, repairing,
 * upgrading, and validating software projects and multi-platform packages.
 *
 * Core Lifecycle:
 * INPUT → INSPECT → UNDERSTAND → ANALYZE → PLAN → PROPOSE → MODIFY → BUILD → TEST → VERIFY → VERSION → RESULT
 *
 * Update/Upgrade Flow:
 * ANALYZE CURRENT VERSION → PLAN UPDATE → COMPATIBILITY CHECK → BACKUP → APPLY CHANGE → BUILD → TEST → VERIFY → VERSION → ROLLBACK IF FAILED
 */

import type { IEngine } from './engine.js';

// ============================================================================
// Supported Platforms & Packages
// ============================================================================
export type SupportedAppPlatform = 'web' | 'android' | 'ios' | 'windows' | 'node' | 'cross_platform';

export type PackageFormat =
  | 'npm_package'
  | 'android_apk'
  | 'android_aab'
  | 'android_project'
  | 'ios_ipa'
  | 'ios_project'
  | 'windows_msix'
  | 'windows_project'
  | 'web_bundle'
  | 'source_tree';

export interface PlatformCapabilityRequirements {
  readonly platform: SupportedAppPlatform;
  readonly requiredToolchains: readonly string[];
  readonly requiredSdks: readonly string[];
  readonly signingRequired: boolean;
  readonly crossCompilationSupported: boolean;
  readonly directBinaryConversionSupported: boolean;
  readonly notes: string;
}

// ============================================================================
// 1. Project / Package Intake & Manifest Analysis
// ============================================================================
export interface ProjectSourceFile {
  readonly path: string;
  readonly content: string;
  readonly sizeBytes: number;
  readonly hash: string;
  readonly language?: string;
  readonly isBinary?: boolean;
}

export interface ProjectPackageInput {
  readonly projectId: string;
  readonly name: string;
  readonly targetPlatform: SupportedAppPlatform;
  readonly format: PackageFormat;
  readonly files: readonly ProjectSourceFile[];
  readonly metadata?: Record<string, unknown>;
  readonly manifestPath?: string;
}

export interface ManifestMetadata {
  readonly applicationId: string;
  readonly name: string;
  readonly version: string;
  readonly versionCode?: number;
  readonly minSdkVersion?: string;
  readonly targetSdkVersion?: string;
  readonly permissions: readonly string[];
  readonly dependencies: Record<string, string>;
  readonly devDependencies?: Record<string, string>;
  readonly entryPoint?: string;
  readonly buildConfig?: Record<string, unknown>;
}

export interface ProjectValidationResult {
  readonly valid: boolean;
  readonly detectedPlatform: SupportedAppPlatform;
  readonly detectedFramework?: string;
  readonly manifest?: ManifestMetadata;
  readonly fileCount: number;
  readonly totalSizeBytes: number;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

// ============================================================================
// 2. Application Structure & Dependency Analysis
// ============================================================================
export interface DirectoryNode {
  readonly name: string;
  readonly path: string;
  readonly type: 'file' | 'directory';
  readonly sizeBytes?: number;
  readonly children?: readonly DirectoryNode[];
}

export interface DependencyAnalysisResult {
  readonly directDependencies: readonly {
    readonly name: string;
    readonly currentVersion: string;
    readonly latestVersion?: string;
    readonly isOutdated: boolean;
    readonly hasSecurityAdvisory: boolean;
    readonly advisorySeverity?: 'low' | 'moderate' | 'high' | 'critical';
  }[];
  readonly circularDependencies: readonly string[][];
  readonly missingDependencies: readonly string[];
  readonly platformCompatibilityNotes: readonly string[];
}

export interface ArchitectureAnalysisResult {
  readonly pattern: 'modular_engine' | 'layered_architecture' | 'microservice' | 'monolithic' | 'component_tree';
  readonly modularityScore: number; // 0 - 100
  readonly decouplingScore: number; // 0 - 100
  readonly architecturalSmells: readonly string[];
  readonly recommendations: readonly string[];
}

// ============================================================================
// 3. Source Code & Static Analysis
// ============================================================================
export interface StaticAnalysisIssue {
  readonly filePath: string;
  readonly line: number;
  readonly column?: number;
  readonly severity: 'info' | 'warning' | 'error' | 'security';
  readonly ruleId: string;
  readonly message: string;
  readonly suggestedFix?: string;
}

export interface SourceCodeAnalysisResult {
  readonly totalFiles: number;
  readonly totalLinesOfCode: number;
  readonly languageBreakdown: Record<string, number>;
  readonly avgCyclomaticComplexity: number;
  readonly highComplexityFiles: readonly { readonly path: string; readonly score: number }[];
  readonly staticIssues: readonly StaticAnalysisIssue[];
  readonly securityVulnerabilities: readonly string[];
  readonly maintainabilityIndex: number; // 0 - 100
}

// ============================================================================
// 4. Runtime & Error Analysis
// ============================================================================
export interface RuntimeErrorDiagnostic {
  readonly errorName: string;
  readonly message: string;
  readonly stackTrace?: string;
  readonly parsedLocation?: {
    readonly file: string;
    readonly line: number;
    readonly column?: number;
  };
  readonly rootCauseDiagnosis: string;
  readonly confidenceScore: number;
  readonly recommendedRepairs: readonly {
    readonly id: string;
    readonly description: string;
    readonly targetFile: string;
    readonly proposedDiff: string;
  }[];
}

// ============================================================================
// 5. Sandboxing, Backups & Rollback Management
// ============================================================================
export interface ProjectSandbox {
  readonly sandboxId: string;
  readonly originalProjectId: string;
  readonly workingCopyFiles: Map<string, ProjectSourceFile>;
  readonly createdTimestamp: number;
  readonly isIsolated: boolean;
  readonly modifiedFiles: Set<string>;
}

export interface ProjectBackupSnapshot {
  readonly snapshotId: string;
  readonly projectId: string;
  readonly timestamp: number;
  readonly reason: string;
  readonly checksum: string;
  readonly files: readonly ProjectSourceFile[];
  readonly manifestSnapshot?: ManifestMetadata;
}

export interface RollbackResult {
  readonly success: boolean;
  readonly restoredSnapshotId: string;
  readonly restoredFilesCount: number;
  readonly message: string;
  readonly checksumVerified: boolean;
}

// ============================================================================
// 6. Code Generation, Modification & Diff Tracking
// ============================================================================
export interface FilePatch {
  readonly path: string;
  readonly operation: 'create' | 'modify' | 'delete';
  readonly oldContent?: string;
  readonly newContent?: string;
  readonly unifiedDiff: string;
  readonly rationale: string;
}

export interface ProposedChangeSet {
  readonly changeSetId: string;
  readonly projectId: string;
  readonly summary: string;
  readonly patches: readonly FilePatch[];
  readonly riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  readonly requiresApproval: boolean;
  readonly approved?: boolean;
  readonly approvedBy?: string;
  readonly appliedTimestamp?: number;
}

export interface RefactoringPlan {
  readonly id: string;
  readonly title: string;
  readonly goal: string;
  readonly proposedPatches: readonly FilePatch[];
  readonly estimatedRisk: 'low' | 'moderate' | 'high';
  readonly expectedImprovements: readonly string[];
}

// ============================================================================
// 7. Build, Test & Regression Orchestration
// ============================================================================
export interface BuildExecutionConfig {
  readonly targetPlatform: SupportedAppPlatform;
  readonly mode: 'debug' | 'release';
  readonly cleanBuild?: boolean;
  readonly envVars?: Record<string, string>;
}

export interface BuildExecutionReport {
  readonly buildId: string;
  readonly success: boolean;
  readonly platform: SupportedAppPlatform;
  readonly durationMs: number;
  readonly compilerOutput: readonly string[];
  readonly artifactSize?: number;
  readonly artifactHash?: string;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

export interface TestExecutionResult {
  readonly testId: string;
  readonly name: string;
  readonly suite: string;
  readonly passed: boolean;
  readonly durationMs: number;
  readonly failureMessage?: string;
}

export interface TestOrchestrationReport {
  readonly totalTests: number;
  readonly passedTests: number;
  readonly failedTests: number;
  readonly skippedTests: number;
  readonly durationMs: number;
  readonly testResults: readonly TestExecutionResult[];
  readonly regressionDetected: boolean;
  readonly regressionDetails?: readonly string[];
}

export interface InvariantVerificationResult {
  readonly verified: boolean;
  readonly confidenceScore: number;
  readonly invariantChecks: readonly {
    readonly name: string;
    readonly passed: boolean;
    readonly details: string;
  }[];
  readonly message: string;
}

// ============================================================================
// 8. Lifecycle & Update / Upgrade Pipelines
// ============================================================================
export type DeveloperLifecycleStage =
  | 'input'
  | 'inspect'
  | 'understand'
  | 'analyze'
  | 'plan'
  | 'propose'
  | 'modify'
  | 'build'
  | 'test'
  | 'verify'
  | 'version'
  | 'result';

export interface DeveloperLifecycleReport {
  readonly lifecycleId: string;
  readonly currentStage: DeveloperLifecycleStage;
  readonly input: ProjectPackageInput;
  readonly validation: ProjectValidationResult;
  readonly understandingSummary: string;
  readonly analysis: {
    readonly sourceCode: SourceCodeAnalysisResult;
    readonly architecture: ArchitectureAnalysisResult;
    readonly dependencies: DependencyAnalysisResult;
  };
  readonly plan: {
    readonly taskTitle: string;
    readonly steps: readonly string[];
    readonly targetChanges: readonly string[];
  };
  readonly proposedChangeSet: ProposedChangeSet;
  readonly buildReport?: BuildExecutionReport;
  readonly testReport?: TestOrchestrationReport;
  readonly verification?: InvariantVerificationResult;
  readonly newVersionTag?: string;
  readonly durationMs: number;
  readonly success: boolean;
  readonly rolledBack?: boolean;
  readonly error?: string;
}

export interface UpdateUpgradeRequest {
  readonly projectId: string;
  readonly targetVersion: string;
  readonly upgradeDescription: string;
  readonly dependencyUpdates?: Record<string, string>;
  readonly applyBreakingChanges?: boolean;
}

export interface UpdateUpgradeReport {
  readonly upgradeId: string;
  readonly previousVersion: string;
  readonly targetVersion: string;
  readonly compatibilityPassed: boolean;
  readonly backupSnapshotId: string;
  readonly changeSet: ProposedChangeSet;
  readonly buildSuccess: boolean;
  readonly testPassed: boolean;
  readonly verified: boolean;
  readonly finalStatus: 'upgraded' | 'rolled_back' | 'rejected_incompatible';
  readonly details: string;
  readonly rollbackExecuted: boolean;
}

// ============================================================================
// 9. Developer Task History & Audit Trail
// ============================================================================
export interface DeveloperAuditRecord {
  readonly id: string;
  readonly timestamp: number;
  readonly projectId: string;
  readonly action: string;
  readonly operatorId: string;
  readonly changeSetId?: string;
  readonly verifiedStatus: boolean;
  readonly previousHash: string;
  readonly recordHash: string;
}

// ============================================================================
// Deep Intelligence Bridge Interfaces (Existing Engines)
// ============================================================================
export interface IDeveloperAICoreBridge {
  generateCode(prompt: string, context: Record<string, unknown>): Promise<string>;
  explainError(error: string, codeSnippet: string): Promise<string>;
}

export interface IDeveloperNeuralBridge {
  embedSnippet(code: string): Promise<readonly number[]>;
  scoreCodeQuality(code: string): Promise<{ confidence: number; maintainability: number }>;
}

export interface IDeveloperAgentBridge {
  planEngineeringTask(goal: string, projectContext: string): Promise<readonly string[]>;
}

export interface IDeveloperKnowledgeBridge {
  queryBestPractices(framework: string, query: string): Promise<readonly string[]>;
}

export interface IDeveloperMemoryBridge {
  retrievePastFixes(errorPattern: string): Promise<readonly { pattern: string; fix: string }[]>;
  recordEngineeringSuccess(task: string, solution: string): Promise<void>;
}

// ============================================================================
// Forward Integration Bridge Interfaces (Future Engines)
// ============================================================================
export interface IDeveloperBuildPackageBridge {
  isAvailable(): boolean;
  requestNativeBuild?(config: unknown): Promise<unknown>;
}

export interface IDeveloperDeploymentBridge {
  isAvailable(): boolean;
  requestDeployment?(payload: unknown): Promise<unknown>;
}

export interface IDeveloperAutomationBridge {
  isAvailable(): boolean;
  triggerWorkflow?(workflowId: string, params: unknown): Promise<unknown>;
}

export interface IDeveloperPermissionsBridge {
  isAvailable(): boolean;
  evaluateChangeAuthorization?(changeSet: ProposedChangeSet): Promise<boolean>;
}

export interface IDeveloperErrorRecoveryBridge {
  isAvailable(): boolean;
  handleUnhandledError?(error: unknown): Promise<unknown>;
}

// ============================================================================
// Main Layer 07 Developer Engine Interface
// ============================================================================
export interface IDeveloperAppEngineeringEngine extends IEngine {
  // Phase 1 Baseline Compatibility (Strict Preserved Contract)
  analyzeCode(code: string, language: string): Promise<{
    readonly syntaxValid: boolean;
    readonly complexityScore: number;
    readonly potentialVulnerabilities: readonly string[];
    readonly suggestions: readonly string[];
  }>;
  generateScaffold(request: {
    readonly templateName: string;
    readonly targetDirectory: string;
    readonly parameters: Record<string, string>;
  }): Promise<{ readonly generatedFiles: readonly string[] }>;
  listAvailableTemplates(): readonly string[];

  // Phase 7 Comprehensive Subsystems
  validateProjectIntake(input: ProjectPackageInput): Promise<ProjectValidationResult>;
  analyzeProjectStructure(input: ProjectPackageInput): Promise<{
    readonly fileTree: DirectoryNode;
    readonly architecture: ArchitectureAnalysisResult;
    readonly dependencies: DependencyAnalysisResult;
  }>;
  analyzeSourceCode(files: readonly ProjectSourceFile[]): Promise<SourceCodeAnalysisResult>;
  diagnoseRuntimeError(diagnosticInput: {
    readonly errorName: string;
    readonly message: string;
    readonly stackTrace?: string;
    readonly codeSnippet?: string;
  }): Promise<RuntimeErrorDiagnostic>;

  // Sandboxed Modification & Rollback
  createSandbox(input: ProjectPackageInput): Promise<ProjectSandbox>;
  createBackup(projectId: string, files: readonly ProjectSourceFile[], reason: string): Promise<ProjectBackupSnapshot>;
  rollbackToBackup(snapshotId: string): Promise<RollbackResult>;
  listBackups(projectId?: string): readonly ProjectBackupSnapshot[];

  // Code Generation & Refactoring
  proposeChangeSet(sandboxId: string, patches: readonly FilePatch[], summary: string): Promise<ProposedChangeSet>;
  applyChangeSet(changeSetId: string, operatorApproval?: string): Promise<{ readonly applied: boolean; readonly message: string }>;
  generateRefactoringPlan(input: ProjectPackageInput, targetGoal: string): Promise<RefactoringPlan>;

  // Build & Test Orchestration
  orchestrateBuild(sandboxId: string, config: BuildExecutionConfig): Promise<BuildExecutionReport>;
  orchestrateTests(sandboxId: string): Promise<TestOrchestrationReport>;
  verifyProjectInvariants(sandboxId: string): Promise<InvariantVerificationResult>;

  // Platform & Package Adapters
  getSupportedPlatforms(): readonly SupportedAppPlatform[];
  getPlatformRequirements(platform: SupportedAppPlatform): PlatformCapabilityRequirements;

  // Complete Autonomous Pipelines
  runCoreLifecycle(input: ProjectPackageInput, taskPrompt: string): Promise<DeveloperLifecycleReport>;
  runUpdateUpgrade(request: UpdateUpgradeRequest, input: ProjectPackageInput): Promise<UpdateUpgradeReport>;

  // Audit Trail & Task History
  getAuditTrail(limit?: number): readonly DeveloperAuditRecord[];
  verifyAuditIntegrity(): { readonly valid: boolean; readonly count: number; readonly checksum: string };

  // Future Engine Bridges
  getBuildPackageBridge(): IDeveloperBuildPackageBridge;
  getDeploymentBridge(): IDeveloperDeploymentBridge;
  getAutomationBridge(): IDeveloperAutomationBridge;
  getPermissionsBridge(): IDeveloperPermissionsBridge;
  getErrorRecoveryBridge(): IDeveloperErrorRecoveryBridge;
}
