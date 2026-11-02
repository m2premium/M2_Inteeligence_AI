/**
 * M2 Intelligence AI - Layer 08: Build & Package Engine Contracts (Phase 8)
 *
 * Defines the complete architecture for a modular, platform-aware Build and Packaging Engine
 * capable of converting supported application source/projects into validated distributable/installable
 * packages when the required platform toolchains and credentials are available.
 *
 * Core Lifecycle:
 * PROJECT → PRE-BUILD ANALYSIS → DEPENDENCY CHECK → PLATFORM CHECK → CONFIGURATION →
 * BUILD → TEST → PACKAGE → SIGNING INTERFACE → VERIFY → ARTIFACT → VERSION → RELEASE RECORD
 *
 * Supported Native Outputs:
 * - Android → APK / AAB
 * - iOS → IPA / xcarchive (when Apple toolchain is available)
 * - Windows → MSIX / EXE / Portable
 * - Web → Production Web / PWA Package
 * - Future Platforms → Extensible adapter interface
 */

import type { IEngine } from './engine.js';
import type { ProjectPackageInput, SupportedAppPlatform, ProjectSourceFile } from './developer.js';

// ============================================================================
// Platform & Package Types
// ============================================================================
export type SupportedBuildPlatform = 'android' | 'ios' | 'windows' | 'web' | 'linux' | 'wasm' | 'custom';

export type PackageOutputFormat =
  | 'android_apk'
  | 'android_aab'
  | 'ios_ipa'
  | 'ios_xcarchive'
  | 'windows_msix'
  | 'windows_exe'
  | 'windows_portable'
  | 'web_pwa'
  | 'web_dist'
  | 'generic_tarball';

export type BuildProfileType = 'debug' | 'release' | 'profile';

export type BuildJobStatus =
  | 'queued'
  | 'analyzing'
  | 'dependency_check'
  | 'configuring'
  | 'compiling'
  | 'testing'
  | 'packaging'
  | 'signing'
  | 'verifying'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type BuildLifecycleStage =
  | 'PROJECT'
  | 'PRE_BUILD_ANALYSIS'
  | 'DEPENDENCY_CHECK'
  | 'PLATFORM_CHECK'
  | 'CONFIGURATION'
  | 'BUILD'
  | 'TEST'
  | 'PACKAGE'
  | 'SIGNING_INTERFACE'
  | 'VERIFY'
  | 'ARTIFACT'
  | 'VERSION'
  | 'RELEASE_RECORD';

// ============================================================================
// 1. Build Profile & Configuration
// ============================================================================
export interface BuildTargetArchitecture {
  readonly name: 'arm64' | 'x64' | 'x86' | 'anycpu' | 'wasm32';
  readonly bits: 32 | 64;
}

export interface BuildProfileConfiguration {
  readonly profile: BuildProfileType;
  readonly targetPlatform: SupportedBuildPlatform;
  readonly outputFormat: PackageOutputFormat;
  readonly targetArchitecture: BuildTargetArchitecture;
  readonly minify: boolean;
  readonly stripDebugSymbols: boolean;
  readonly generateSourceMaps: boolean;
  readonly treeShaking: boolean;
  readonly obfuscate: boolean;
  readonly optimizeAssets: boolean;
  readonly environmentVariables: Record<string, string>;
  readonly customFlags: readonly string[];
  readonly timeoutMs: number;
}

// ============================================================================
// 2. Toolchain & Environment Detection
// ============================================================================
export interface ToolchainCliTool {
  readonly name: string;
  readonly path: string;
  readonly version: string;
  readonly available: boolean;
  readonly minRequiredVersion?: string;
}

export interface SigningIdentityInfo {
  readonly id: string;
  readonly name: string;
  readonly type: 'android_keystore' | 'apple_codesign' | 'windows_authenticode' | 'web_integrity';
  readonly subject: string;
  readonly validUntil: string;
  readonly isExpired: boolean;
  readonly isSelfSigned: boolean;
}

export interface PlatformToolchainInfo {
  readonly platform: SupportedBuildPlatform;
  readonly detected: boolean;
  readonly toolchainName: string;
  readonly toolchainVersion: string;
  readonly sdkPath?: string;
  readonly cliTools: readonly ToolchainCliTool[];
  readonly availableSigningIdentities: readonly SigningIdentityInfo[];
  readonly missingPrerequisites: readonly string[];
  readonly canCrossCompile: boolean;
  readonly notes: string;
}

export interface BuildEnvironmentValidationReport {
  readonly valid: boolean;
  readonly timestamp: number;
  readonly hostOs: string;
  readonly hostArchitecture: string;
  readonly nodeVersion: string;
  readonly availableMemoryBytes: number;
  readonly freeDiskSpaceBytes: number;
  readonly sandboxingSupported: boolean;
  readonly toolchains: readonly PlatformToolchainInfo[];
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
}

// ============================================================================
// 3. Dependency Resolution & Pre-Build Analysis
// ============================================================================
export interface DependencyCheckItem {
  readonly name: string;
  readonly requestedVersion: string;
  readonly resolvedVersion: string;
  readonly isDirect: boolean;
  readonly hasKnownVulnerability: boolean;
  readonly severity?: 'low' | 'medium' | 'high' | 'critical';
  readonly license: string;
  readonly licensePermitted: boolean;
}

export interface DependencyResolutionReport {
  readonly resolved: boolean;
  readonly totalDependencies: number;
  readonly directDependenciesCount: number;
  readonly transitiveDependenciesCount: number;
  readonly vulnerabilitiesCount: number;
  readonly unpermittedLicensesCount: number;
  readonly lockfileConsistent: boolean;
  readonly offlineCacheReady: boolean;
  readonly items: readonly DependencyCheckItem[];
  readonly resolutionDurationMs: number;
}

export interface PreBuildAnalysisReport {
  readonly projectId: string;
  readonly targetPlatform: SupportedBuildPlatform;
  readonly manifestValid: boolean;
  readonly manifestName: string;
  readonly manifestVersion: string;
  readonly codeCompleteness: number; // 0 - 100
  readonly detectedEntrypoint?: string;
  readonly potentialBlockers: readonly string[];
  readonly estimatedBuildDurationSec: number;
  readonly recommendedProfile: BuildProfileType;
}

// ============================================================================
// 4. Platform-Specific Build Adapter Interface
// ============================================================================
export interface AdapterValidationResult {
  readonly valid: boolean;
  readonly platform: SupportedBuildPlatform;
  readonly requiredFilesPresent: boolean;
  readonly missingRequiredFiles: readonly string[];
  readonly validationIssues: readonly string[];
}

export interface AdapterCompileResult {
  readonly success: boolean;
  readonly intermediateFilesCount: number;
  readonly compileDurationMs: number;
  readonly compilerOutput: readonly string[];
  readonly errorDetails?: string;
}

export interface AdapterPackageResult {
  readonly success: boolean;
  readonly outputFormat: PackageOutputFormat;
  readonly rawPackageBytes: number;
  readonly bundleManifest: readonly { path: string; sizeBytes: number; hash: string }[];
  readonly internalStructureValid: boolean;
  readonly errorDetails?: string;
}

export interface InstallabilityCheckResult {
  readonly installable: boolean;
  readonly simulatedTargetVersion: string;
  readonly platformArchitectureMatch: boolean;
  readonly manifestSchemaMatchesHost: boolean;
  readonly missingRuntimeLibraries: readonly string[];
  readonly notes: string;
}

export interface BuildExecutionContext {
  readonly jobId: string;
  readonly project: ProjectPackageInput;
  readonly profileConfig: BuildProfileConfiguration;
  readonly workingDirectory: string;
  readonly toolchain: PlatformToolchainInfo;
  readonly logger: IBuildLogStream;
}

export interface IPlatformBuildAdapter {
  readonly platform: SupportedBuildPlatform;
  readonly displayName: string;
  readonly supportedFormats: readonly PackageOutputFormat[];

  detectToolchain(): Promise<PlatformToolchainInfo>;
  validateProject(project: ProjectPackageInput): Promise<AdapterValidationResult>;
  compile(context: BuildExecutionContext): Promise<AdapterCompileResult>;
  package(context: BuildExecutionContext, compiled: AdapterCompileResult): Promise<AdapterPackageResult>;
  verifyInstallability(context: BuildExecutionContext, pkg: AdapterPackageResult): Promise<InstallabilityCheckResult>;
}

// ============================================================================
// 5. Signing & Provisioning Interface
// ============================================================================
export interface SigningCredentials {
  readonly profileId: string;
  readonly keyAlias?: string;
  readonly keystoreDataOrPath?: string;
  readonly certificateSubject?: string;
  readonly privateKeySecretPlaceholder?: string; // Secret masking guarantee
}

export interface SigningResult {
  readonly signed: boolean;
  readonly algorithm: string;
  readonly signatureHash: string;
  readonly certificateThumbprint: string;
  readonly timestamp: number;
  readonly signerIdentity: string;
  readonly dryRun: boolean;
  readonly verificationPassed: boolean;
  readonly error?: string;
}

export interface ISigningProvisioningManager {
  listAvailableSigningProfiles(platform: SupportedBuildPlatform): Promise<readonly SigningIdentityInfo[]>;
  signPackage(
    platform: SupportedBuildPlatform,
    packageBytesLength: number,
    packageHash: string,
    credentials: SigningCredentials,
    dryRun?: boolean
  ): Promise<SigningResult>;
  verifyPackageSignature(
    platform: SupportedBuildPlatform,
    packageHash: string,
    signingResult: SigningResult
  ): Promise<boolean>;
}

// ============================================================================
// 6. Build Artifact, Checksums & Reproducibility
// ============================================================================
export interface ChecksumCollection {
  readonly sha256: string;
  readonly sha512: string;
  readonly md5: string;
}

export interface BuildReproducibilityMetadata {
  readonly deterministicSourceHash: string;
  readonly toolchainVersion: string;
  readonly buildTimestampUtc: string;
  readonly sanitizedEnvironment: Record<string, string>;
  readonly reproducible: boolean;
}

export interface BuildArtifactDetail {
  readonly id: string;
  readonly jobId: string;
  readonly projectId: string;
  readonly targetPlatform: SupportedBuildPlatform;
  readonly format: PackageOutputFormat;
  readonly filename: string;
  readonly sizeBytes: number;
  readonly hashes: ChecksumCollection;
  readonly mimeType: string;
  readonly version: string;
  readonly buildNumber: number;
  readonly profile: BuildProfileType;
  readonly timestamp: number;
  readonly reproducibility: BuildReproducibilityMetadata;
  readonly verificationStatus: 'verified' | 'unverified' | 'failed';
  readonly signingInfo?: SigningResult;
  readonly filesManifest: readonly { path: string; sizeBytes: number; hash: string }[];
}

export interface ArtifactVerificationSummary {
  readonly verified: boolean;
  readonly packageValidated: boolean;
  readonly installabilityChecked: boolean;
  readonly integrityVerified: boolean;
  readonly testsPassed: boolean;
  readonly postBuildDiagnosticsPassed: boolean;
  readonly finalStatus: 'VERIFIED_SUCCESS' | 'UNVERIFIED' | 'INTEGRITY_FAILURE' | 'VERIFICATION_FAILED';
  readonly verificationChecks: readonly {
    readonly checkName: string;
    readonly passed: boolean;
    readonly message: string;
  }[];
}

export interface ReleaseRecord {
  readonly releaseId: string;
  readonly artifactId: string;
  readonly projectId: string;
  readonly version: string;
  readonly platform: SupportedBuildPlatform;
  readonly format: PackageOutputFormat;
  readonly releaseTag: string;
  readonly sha256: string;
  readonly sizeBytes: number;
  readonly releaseTimestamp: number;
  readonly releaseNotes: string;
  readonly auditChecksum: string;
}

// ============================================================================
// 7. Logging & Diagnostics Stream
// ============================================================================
export type BuildLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface BuildLogLine {
  readonly timestamp: number;
  readonly level: BuildLogLevel;
  readonly stage: BuildLifecycleStage;
  readonly message: string;
  readonly maskedSecretsCount?: number;
}

export interface IBuildLogStream {
  append(level: BuildLogLevel, stage: BuildLifecycleStage, message: string): void;
  getLogs(): readonly BuildLogLine[];
  clear(): void;
  maskSecret(secret: string): void;
}

// ============================================================================
// 8. Build Job & Lifecycle Management
// ============================================================================
export interface BuildJobRequest {
  readonly project: ProjectPackageInput;
  readonly targetPlatform: SupportedBuildPlatform;
  readonly outputFormat: PackageOutputFormat;
  readonly profile?: BuildProfileType;
  readonly signingCredentials?: SigningCredentials;
  readonly customFlags?: readonly string[];
  readonly skipTests?: boolean;
}

export interface BuildJobProgress {
  readonly jobId: string;
  readonly status: BuildJobStatus;
  readonly stage: BuildLifecycleStage;
  readonly progressPercent: number; // 0 - 100
  readonly currentActivity: string;
  readonly startedAt: number;
  readonly updatedAt: number;
  readonly completedAt?: number;
  readonly error?: string;
}

export interface BuildLifecycleReport {
  readonly jobId: string;
  readonly projectId: string;
  readonly targetPlatform: SupportedBuildPlatform;
  readonly outputFormat: PackageOutputFormat;
  readonly profile: BuildProfileType;
  readonly stagesExecuted: readonly BuildLifecycleStage[];
  readonly preBuildAnalysis: PreBuildAnalysisReport;
  readonly dependencyResolution: DependencyResolutionReport;
  readonly toolchainUsed: PlatformToolchainInfo;
  readonly compileSuccess: boolean;
  readonly packageSuccess: boolean;
  readonly testSuccess: boolean;
  readonly signingResult?: SigningResult;
  readonly verification: ArtifactVerificationSummary;
  readonly artifact?: BuildArtifactDetail;
  readonly releaseRecord?: ReleaseRecord;
  readonly totalDurationMs: number;
  readonly overallSuccess: boolean;
  readonly logsCount: number;
}

export type BuildJobEventListener = (progress: BuildJobProgress) => void;

export interface IBuildJobManager {
  submitJob(request: BuildJobRequest): Promise<string>;
  getJob(jobId: string): BuildJobProgress | undefined;
  getJobReport(jobId: string): BuildLifecycleReport | undefined;
  getJobLogs(jobId: string): readonly BuildLogLine[];
  cancelJob(jobId: string): Promise<boolean>;
  listActiveJobs(): readonly BuildJobProgress[];
  listRecentJobs(limit?: number): readonly BuildJobProgress[];
  subscribeToJob(jobId: string, listener: BuildJobEventListener): () => void;
}

// ============================================================================
// 9. Build Audit Trail
// ============================================================================
export interface BuildAuditRecord {
  readonly recordId: string;
  readonly jobId: string;
  readonly action: 'JOB_SUBMITTED' | 'PRE_BUILD' | 'BUILD_COMPILE' | 'SIGNING' | 'VERIFY' | 'RELEASE_EMITTED' | 'JOB_CANCELLED' | 'JOB_FAILED';
  readonly targetPlatform: SupportedBuildPlatform;
  readonly timestamp: number;
  readonly status: 'success' | 'failure' | 'cancelled';
  readonly actor: string;
  readonly previousHash: string;
  readonly currentHash: string;
}

// ============================================================================
// 10. Intelligence Bridges (AI Core, Neural, Agent, Knowledge, Developer)
// ============================================================================
export interface IBuildAICoreBridge {
  analyzeCompilationDiagnostics(compilerOutput: readonly string[]): Promise<{
    rootCause: string;
    fixSuggestion: string;
    severity: 'warning' | 'error' | 'fatal';
  }>;
}

export interface IBuildNeuralBridge {
  predictBuildDurationAndRisk(project: ProjectPackageInput, profile: BuildProfileType): Promise<{
    estimatedSeconds: number;
    failureProbability: number;
    recommendedOptimizations: readonly string[];
  }>;
}

export interface IBuildAgentBridge {
  orchestrateMultiPlatformBuilds(
    project: ProjectPackageInput,
    targets: readonly SupportedBuildPlatform[]
  ): Promise<readonly string[]>;
}

export interface IBuildKnowledgeBridge {
  lookupToolchainBestPractices(platform: SupportedBuildPlatform): Promise<readonly string[]>;
}

export interface IBuildDeveloperBridge {
  createPreBuildSnapshot(project: ProjectPackageInput): Promise<string>;
  rollbackFromBuildSnapshot(snapshotId: string): Promise<boolean>;
}

// Prepared bridge for Phase 9: Deployment Engine
export interface IBuildDeploymentBridge {
  isReadyForDeployment(artifact: BuildArtifactDetail): boolean;
  prepareDeploymentManifest(artifact: BuildArtifactDetail): Record<string, unknown>;
}

// ============================================================================
// 11. Main Build & Package Engine Contract
// ============================================================================
export interface IBuildPackageEngine extends IEngine {
  // Phase 1 Legacy Compatibility methods
  triggerBuild(config: {
    readonly target: 'web' | 'node-container' | 'wasm' | 'binary';
    readonly optimizationLevel: 'none' | 'basic' | 'advanced';
    readonly generateSourceMaps: boolean;
  }): Promise<{
    readonly id: string;
    readonly target: string;
    readonly hash: string;
    readonly sizeBytes: number;
    readonly timestamp: number;
    readonly status: 'success' | 'failed';
  }>;
  verifyArtifactIntegrity(artifactId: string, expectedHash: string): Promise<boolean>;
  getBuildHistory(): readonly {
    readonly id: string;
    readonly target: string;
    readonly hash: string;
    readonly sizeBytes: number;
    readonly timestamp: number;
    readonly status: 'success' | 'failed';
  }[];

  // Phase 8 Full Lifecycle & Job Management
  submitBuildJob(request: BuildJobRequest): Promise<string>;
  getJobProgress(jobId: string): BuildJobProgress | undefined;
  getJobReport(jobId: string): BuildLifecycleReport | undefined;
  getJobLogs(jobId: string): readonly BuildLogLine[];
  cancelBuildJob(jobId: string): Promise<boolean>;
  listActiveJobs(): readonly BuildJobProgress[];
  listRecentJobs(limit?: number): readonly BuildJobProgress[];

  // Platform & Environment
  validateBuildEnvironment(): Promise<BuildEnvironmentValidationReport>;
  detectPlatformToolchain(platform: SupportedBuildPlatform): Promise<PlatformToolchainInfo>;
  registerPlatformAdapter(adapter: IPlatformBuildAdapter): void;
  getPlatformAdapter(platform: SupportedBuildPlatform): IPlatformBuildAdapter | undefined;
  listSupportedPlatforms(): readonly SupportedBuildPlatform[];

  // Artifact & Signing
  getArtifact(artifactId: string): BuildArtifactDetail | undefined;
  listArtifacts(): readonly BuildArtifactDetail[];
  verifyArtifactMultiStage(artifactId: string): Promise<ArtifactVerificationSummary>;
  listReleases(): readonly ReleaseRecord[];

  // Audit
  getAuditTrail(limit?: number): readonly BuildAuditRecord[];
  verifyAuditIntegrity(): { valid: boolean; count: number; checksum: string };
}
