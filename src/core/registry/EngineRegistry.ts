/**
 * M2 Intelligence AI - Engine Registry & Dependency Inversion Container
 * Enforces single source of truth, lifecycle orchestration, compatibility validation,
 * and zero-duplicate engine registration.
 */

import type {
  EngineContext,
  EngineEvent,
  EngineHealthReport,
  EngineMetadata,
  EngineStatus,
  IEngine,
} from '../contracts/engine.js';

export class EngineRegistry {
  private static instance: EngineRegistry;
  private readonly engines: Map<string, IEngine> = new Map();
  private readonly engineStatuses: Map<string, EngineStatus> = new Map();
  private readonly eventListeners: Set<(event: EngineEvent) => void> = new Set();
  private readonly eventHistory: EngineEvent[] = [];
  private readonly coreVersion: string = '1.0.0-foundation';

  private constructor() {}

  public static getInstance(): EngineRegistry {
    if (!EngineRegistry.instance) {
      EngineRegistry.instance = new EngineRegistry();
    }
    return EngineRegistry.instance;
  }

  /**
   * Resets registry for testing or cleanly re-bootstrapping
   */
  public reset(): void {
    this.engines.clear();
    this.engineStatuses.clear();
    this.eventListeners.clear();
    this.eventHistory.length = 0;
  }

  /**
   * Registers a foundation engine.
   * Throws if an engine with the same ID or same Layer is already registered (no duplicates).
   */
  public register(engine: IEngine): void {
    const meta = engine.metadata;
    if (this.engines.has(meta.id)) {
      throw new Error(
        `[EngineRegistry Conflict] Engine with ID '${meta.id}' is already registered. Duplicate implementations forbidden.`
      );
    }

    // Check layer uniqueness to guarantee 1-to-1 foundation mapping
    for (const [, existing] of this.engines) {
      if (existing.metadata.layer === meta.layer) {
        throw new Error(
          `[EngineRegistry Conflict] Layer ${meta.layer} is already implemented by '${existing.metadata.id}'. Cannot register duplicate '${meta.id}'.`
        );
      }
    }

    this.engines.set(meta.id, engine);
    this.engineStatuses.set(meta.id, 'registered');

    this.emitEvent({
      id: `evt-reg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      engineId: meta.id,
      eventType: 'ENGINE_REGISTERED',
      payload: {
        id: meta.id,
        name: meta.name,
        layer: meta.layer,
        version: meta.version,
        tier: meta.tier,
      },
      timestamp: Date.now(),
    });
  }

  public getEngine<T extends IEngine>(id: string): T | undefined {
    return this.engines.get(id) as T | undefined;
  }

  public getEngineByLayer<T extends IEngine>(layer: number): T | undefined {
    for (const engine of this.engines.values()) {
      if (engine.metadata.layer === layer) {
        return engine as T;
      }
    }
    return undefined;
  }

  public getAllEngines(): readonly IEngine[] {
    return Array.from(this.engines.values()).sort(
      (a, b) => a.metadata.layer - b.metadata.layer
    );
  }

  public getStatus(id: string): EngineStatus {
    return this.engineStatuses.get(id) || 'error';
  }

  public getCoreVersion(): string {
    return this.coreVersion;
  }

  public getContext(): EngineContext {
    return {
      environment: 'development',
      coreVersion: this.coreVersion,
      getEngine: (id: string) => this.getEngine(id),
      emitEvent: (event: EngineEvent) => this.emitEvent(event),
      log: (level, msg, meta) => {
        console.log(`[M2:${level.toUpperCase()}] ${msg}`, meta ?? '');
      },
    };
  }

  /**
   * Returns registered engines sorted topologically based on declared dependencies.
   */
  public getTopologicallySortedEngines(): readonly IEngine[] {
    const all = Array.from(this.engines.values());
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const sorted: IEngine[] = [];

    const visit = (eng: IEngine) => {
      const id = eng.metadata.id;
      if (visited.has(id)) return;
      if (visiting.has(id)) {
        visited.add(id);
        sorted.push(eng);
        return;
      }
      visiting.add(id);
      for (const depId of eng.metadata.dependencies) {
        const depEng = this.engines.get(depId);
        if (depEng) {
          visit(depEng);
        }
      }
      visiting.delete(id);
      visited.add(id);
      sorted.push(eng);
    };

    for (const eng of all) {
      visit(eng);
    }
    return sorted;
  }

  /**
   * Initializes all registered engines in strict topological dependency order.
   */
  public async initializeAll(): Promise<void> {
    const sortedEngines = this.getTopologicallySortedEngines();
    const context: EngineContext = {
      environment: 'development',
      coreVersion: this.coreVersion,
      getEngine: (id: string) => this.getEngine(id),
      emitEvent: (event: EngineEvent) => this.emitEvent(event),
      log: (level, msg, meta) => {
        console.log(`[M2:${level.toUpperCase()}] ${msg}`, meta ?? '');
      },
    };

    for (const engine of sortedEngines) {
      const id = engine.metadata.id;
      try {
        this.engineStatuses.set(id, 'initializing');
        await engine.initialize(context);
        this.engineStatuses.set(id, 'active');
        this.emitEvent({
          id: `evt-init-${Date.now()}-${id}`,
          engineId: id,
          eventType: 'ENGINE_INITIALIZED',
          payload: { version: engine.metadata.version },
          timestamp: Date.now(),
        });
      } catch (err) {
        this.engineStatuses.set(id, 'error');
        this.emitEvent({
          id: `evt-err-${Date.now()}-${id}`,
          engineId: id,
          eventType: 'ENGINE_INIT_ERROR',
          payload: { error: err instanceof Error ? err.message : String(err) },
          timestamp: Date.now(),
        });
        throw err;
      }
    }
  }

  /**
   * Starts all active engines
   */
  public async startAll(): Promise<void> {
    for (const engine of this.getAllEngines()) {
      await engine.start();
    }
  }

  /**
   * Performs an integrated health check across all registered foundation engines.
   */
  public async healthCheckAll(): Promise<readonly EngineHealthReport[]> {
    const reports: EngineHealthReport[] = [];
    for (const engine of this.getAllEngines()) {
      try {
        const report = await engine.healthCheck();
        reports.push(report);
      } catch (err) {
        reports.push({
          engineId: engine.metadata.id,
          healthy: false,
          status: 'error',
          latencyMs: 0,
          message: `Health check failure: ${err instanceof Error ? err.message : String(err)}`,
          timestamp: Date.now(),
        });
      }
    }
    return reports;
  }

  public emitEvent(event: EngineEvent): void {
    this.eventHistory.push(event);
    if (this.eventHistory.length > 200) {
      this.eventHistory.shift();
    }
    for (const listener of this.eventListeners) {
      try {
        listener(event);
      } catch (err) {
        console.error('[EngineRegistry Event Dispatch Error]', err);
      }
    }
  }

  public subscribe(listener: (event: EngineEvent) => void): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  public getEventHistory(): readonly EngineEvent[] {
    return [...this.eventHistory];
  }
}
