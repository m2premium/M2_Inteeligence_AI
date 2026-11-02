/**
 * M2 Intelligence AI - Foundation Engine Contract
 * Defines the universal base lifecycle, metadata, and compatibility requirements
 * for all 17 foundation engines.
 */

export type EngineTier =
  | 'intelligence'
  | 'memory_knowledge'
  | 'execution'
  | 'governance'
  | 'lifecycle'
  | 'interface';

export type EngineStatus =
  | 'registered'
  | 'initializing'
  | 'active'
  | 'suspended'
  | 'degraded'
  | 'migrating'
  | 'error';

export interface EngineMetadata {
  /** Unique canonical engine identifier (e.g., 'ai_core', 'agent_engine') */
  readonly id: string;
  /** Human-readable engine designation */
  readonly name: string;
  /** Foundation layer number (1 to 17) */
  readonly layer: number;
  /** Architectural tier grouping */
  readonly tier: EngineTier;
  /** Semantic version string (e.g. '1.0.0') */
  readonly version: string;
  /** API versions supported by this engine for backward compatibility */
  readonly supportedApiVersions: string[];
  /** Required sibling engine IDs */
  readonly dependencies: readonly string[];
  /** Declared architectural capabilities */
  readonly capabilities: readonly string[];
  /** Engine description and responsibilities */
  readonly description: string;
}

export interface EngineHealthReport {
  readonly engineId: string;
  readonly healthy: boolean;
  readonly status: EngineStatus;
  readonly latencyMs: number;
  readonly message: string;
  readonly details?: Record<string, unknown>;
  readonly timestamp: number;
}

export interface EngineContext {
  readonly environment: 'development' | 'staging' | 'production';
  readonly coreVersion: string;
  readonly getEngine: <T extends IEngine>(id: string) => T | undefined;
  readonly emitEvent: (event: EngineEvent) => void;
  readonly log: (level: 'info' | 'warn' | 'error' | 'debug', message: string, meta?: unknown) => void;
}

export interface EngineEvent {
  readonly id: string;
  readonly engineId: string;
  readonly eventType: string;
  readonly payload: unknown;
  readonly timestamp: number;
}

/**
 * Universal interface that every one of the 17 M2 foundation engines MUST implement.
 */
export interface IEngine {
  readonly metadata: EngineMetadata;
  getStatus(): EngineStatus;
  initialize(context: EngineContext): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  healthCheck(): Promise<EngineHealthReport>;
}
