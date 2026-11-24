/**
 * M2 Intelligence AI - Phase 16: Voice & Multimodal Intelligence Contracts
 * 
 * Defines standardized, robust contracts for the unified multimodal intelligence layer:
 * - Text input and output
 * - Voice input with Speech-to-Text (STT)
 * - Voice output with Text-to-Speech (TTS)
 * - Image understanding and vision analysis
 * - Document/PDF intake and analysis
 * - ZIP/project/application package intake
 * - Application/project structure inspection handoff to Layer 07 Developer Engine
 * - Metadata extraction and cryptographic provenance validation
 * 
 * REQUIRED GENERAL PIPELINE:
 * INPUT → VALIDATE → IDENTIFY TYPE → SECURE PREPROCESS → EXTRACT CONTENT/METADATA 
 * → CONTEXT ASSEMBLY → M2 Neural Intelligence Analysis → Agent Planning → Appropriate Engine/Tool → VERIFY → RESULT
 * 
 * APPLICATION/PACKAGE WORKFLOW:
 * UPLOAD → VALIDATE → IDENTIFY → SECURE INSPECTION → CREATE WORKING COPY 
 * → Developer & App Engineering Engine → Deep Neural Analysis → Agent Plan → Result
 */

import type { IEngine, EngineHealthReport } from './engine.js';
import type { ProjectPackageInput, DirectoryNode, SupportedAppPlatform } from './developer.js';
import type { ConfidenceAssessment } from './neural.js';

// ============================================================================
// 1. Modalities & Pipeline Stages
// ============================================================================

export type ModalityType = 'text' | 'voice_audio' | 'image' | 'video' | 'document' | 'package_archive';

export type MultimodalPipelineStage =
  | 'INPUT'
  | 'VALIDATE'
  | 'IDENTIFY_TYPE'
  | 'SECURE_PREPROCESS'
  | 'EXTRACT_METADATA'
  | 'CONTEXT_ASSEMBLY'
  | 'NEURAL_ANALYSIS'
  | 'AGENT_PLANNING'
  | 'EXECUTE_TOOL'
  | 'VERIFY'
  | 'RESULT';

export type PackageWorkflowStage =
  | 'UPLOAD'
  | 'VALIDATE'
  | 'IDENTIFY'
  | 'SECURE_INSPECTION'
  | 'CREATE_WORKING_COPY'
  | 'DEV_ENGINE_HANDOFF'
  | 'NEURAL_ANALYSIS'
  | 'AGENT_PLAN'
  | 'RESULT';

// ============================================================================
// 2. Provenance & Security
// ============================================================================

export type ProvenanceSource = 'user_upload' | 'ai_generated' | 'extracted_content' | 'tool_output';

export interface ProvenanceRecord {
  readonly id: string;
  readonly source: ProvenanceSource;
  readonly originName?: string;
  readonly mimeType?: string;
  readonly sha256: string;
  readonly timestamp: number;
  readonly verifiedByUser: boolean;
  readonly generatedByModelId?: string;
}

export type SecurityScanVerdict = 'clean' | 'flagged' | 'quarantined' | 'binary_blocked_from_execution';

export interface SecurityScanReport {
  readonly verdict: SecurityScanVerdict;
  readonly isBinaryExecutionBlocked: boolean; // INVARIANT: Unknown binaries are NEVER executed
  readonly warnings: readonly string[];
  readonly scannedAt: number;
  readonly permissionsVerified: boolean;
}

// ============================================================================
// 3. Attachments & Extracted Metadata
// ============================================================================

export interface ImageMetadata {
  readonly width?: number;
  readonly height?: number;
  readonly format: string;
  readonly colorSpace?: string;
  readonly visualTags?: readonly string[];
  readonly dominantColors?: readonly string[];
}

export interface DocumentMetadata {
  readonly pageCount: number;
  readonly estimatedWordCount: number;
  readonly estimatedTokenCount: number;
  readonly documentFormat: 'pdf' | 'markdown' | 'text' | 'json' | 'csv' | 'code' | 'excel' | 'word' | 'presentation' | 'other';
  readonly tableOfContents?: readonly string[];
  readonly characterCount: number;
}

export interface PackageFileEntry {
  readonly path: string;
  readonly sizeBytes: number;
  readonly isDirectory: boolean;
  readonly isBinary: boolean;
  readonly extension: string;
  readonly sha256?: string;
  readonly previewText?: string;
}

export interface PackageInspectionResult {
  readonly packageName: string;
  readonly totalFiles: number;
  readonly totalBytes: number;
  readonly detectedPlatform: SupportedAppPlatform;
  readonly detectedFramework?: string;
  readonly detectedManifest?: string;
  readonly fileEntries: readonly PackageFileEntry[];
  readonly securityVerdict: SecurityScanReport;
  readonly developerHandoffSuccess: boolean;
  readonly workingCopyCreated: boolean;
  readonly sandboxId?: string;
  readonly directoryTree?: DirectoryNode;
}

export interface MultimodalAttachment {
  readonly id: string;
  readonly name: string;
  readonly modality: ModalityType;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly rawBase64?: string;
  readonly extractedText?: string;
  readonly imageMetadata?: ImageMetadata;
  readonly documentMetadata?: DocumentMetadata;
  readonly packageInspection?: PackageInspectionResult;
  readonly securityScan: SecurityScanReport;
  readonly provenance: ProvenanceRecord;
}

// ============================================================================
// 4. Voice & Speech Specifications
// ============================================================================

export interface VoiceInputResult {
  readonly transcript: string;
  readonly audioDurationMs: number;
  readonly confidence: number;
  readonly language: string;
  readonly isFinal: boolean;
  readonly words?: readonly { word: string; startMs: number; endMs: number }[];
}

export interface SpeechSynthesisOptions {
  readonly voiceName?: string;
  readonly rate?: number; // 0.5 to 2.0 (default 1.0)
  readonly pitch?: number; // 0.5 to 1.5 (default 1.0)
  readonly volume?: number; // 0.0 to 1.0 (default 1.0)
  readonly language?: string;
}

export interface AudioSynthesisResult {
  readonly audioUrl?: string;
  readonly durationMs: number;
  readonly spokenText: string;
  readonly voiceUsed: string;
  readonly synthesisMethod: 'web_speech_api' | 'neural_audio_stream' | 'fallback_oscillator';
}

// ============================================================================
// 5. Unified Multimodal Processing Request & Result
// ============================================================================

export interface ProcessMultimodalInputRequest {
  readonly sessionId?: string;
  readonly textPrompt: string;
  readonly attachments?: readonly (MultimodalAttachment | File | Blob | { name: string; type: string; data: ArrayBuffer | string })[];
  readonly voiceAudioBlob?: Blob | ArrayBuffer;
  readonly voiceAudioMimeType?: string;
  readonly generateVoiceOutput?: boolean;
  readonly speechOptions?: SpeechSynthesisOptions;
  readonly saveToMemoryRequested?: boolean; // Requirement 8: Integrate when explicitly requested
  readonly saveToKnowledgeRequested?: boolean; // Requirement 8: Integrate when explicitly requested
}

export interface MultimodalProcessingProgress {
  readonly stage: MultimodalPipelineStage | PackageWorkflowStage;
  readonly stageDescription: string;
  readonly progressPercent: number;
  readonly activeComponent: string;
  readonly timestamp: number;
}

export interface MultimodalProcessingResult {
  readonly requestId: string;
  readonly sessionId: string;
  readonly success: boolean;
  readonly textResponse: string;
  readonly voiceOutput?: AudioSynthesisResult;
  readonly processedAttachments: readonly MultimodalAttachment[];
  readonly pipelineStagesExecuted: readonly string[];
  readonly neuralReasoningSummary?: string;
  readonly agentPlanSummary?: string;
  readonly toolsExecuted?: readonly string[];
  readonly provenanceChain: readonly ProvenanceRecord[];
  readonly confidence: ConfidenceAssessment;
  readonly durationMs: number;
  readonly offlineProcessed: boolean;
  readonly memoryIntegrated: boolean;
  readonly knowledgeIntegrated: boolean;
  readonly error?: string;
}

// ============================================================================
// 6. Offline Queue & Synchronization
// ============================================================================

export interface QueuedMultimodalTask {
  readonly taskId: string;
  readonly request: ProcessMultimodalInputRequest;
  readonly queuedAt: number;
  readonly retryCount: number;
  readonly status: 'pending' | 'syncing' | 'completed' | 'failed';
  readonly lastError?: string;
}

export interface MultimodalSessionContext {
  readonly sessionId: string;
  readonly createdAt: number;
  readonly lastActiveAt: number;
  readonly history: readonly {
    readonly userRequest: ProcessMultimodalInputRequest;
    readonly result: MultimodalProcessingResult;
    readonly timestamp: number;
  }[];
}

// ============================================================================
// 7. Layer 16 Contract: IMultimodalIntelligenceEngine
// ============================================================================

export interface IMultimodalIntelligenceEngine extends IEngine {
  /**
   * Primary entry point executing the verified 10-stage multimodal pipeline
   */
  processMultimodalInput(
    request: ProcessMultimodalInputRequest,
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal
  ): Promise<MultimodalProcessingResult>;

  /**
   * Voice STT: Speech to text processing
   */
  transcribeAudio(
    audioData: Blob | ArrayBuffer,
    mimeType?: string
  ): Promise<VoiceInputResult>;

  /**
   * Voice TTS: Text to speech synthesis
   */
  synthesizeSpeech(
    text: string,
    options?: SpeechSynthesisOptions
  ): Promise<AudioSynthesisResult>;

  /**
   * Document intake and structural extraction
   */
  processDocument(
    name: string,
    mimeType: string,
    data: ArrayBuffer | string
  ): Promise<MultimodalAttachment>;

  /**
   * Image intake, validation, and visual understanding
   */
  processImage(
    name: string,
    mimeType: string,
    data: ArrayBuffer | string
  ): Promise<MultimodalAttachment>;

  /**
   * ZIP/Application package intake, secure inspection, and handoff to Developer Engine
   */
  inspectAndHandoffPackage(
    name: string,
    data: ArrayBuffer,
    onProgress?: (progress: MultimodalProcessingProgress) => void
  ): Promise<PackageInspectionResult>;

  /**
   * Session context management
   */
  getSession(sessionId: string): MultimodalSessionContext | undefined;
  listSessions(): readonly MultimodalSessionContext[];
  clearSession(sessionId: string): void;

  /**
   * Offline queuing and synchronization
   */
  getOfflineQueue(): readonly QueuedMultimodalTask[];
  syncOfflineQueue(): Promise<{ processed: number; failed: number }>;

  /**
   * Cancellation
   */
  cancelTask(taskId: string): boolean;
}
