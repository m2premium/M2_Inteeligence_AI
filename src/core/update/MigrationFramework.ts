/**
 * M2 Intelligence AI - Migration Framework
 * Manages reversible schema migrations, configuration transforms, and intermediate checkpoints.
 */

import type {
  DataMigrationStep,
  ConfigurationMigrationStep,
  MigrationCheckpoint,
  MigrationExecutionContext,
} from '../contracts/update_upgrade.js';

export class MigrationFramework {
  private readonly dataMigrations: Map<string, DataMigrationStep> = new Map();
  private readonly configMigrations: Map<string, ConfigurationMigrationStep> = new Map();
  private readonly appliedMigrations: string[] = ['2.0.0'];
  private readonly checkpoints: MigrationCheckpoint[] = [];

  public constructor() {
    this.registerBaselineMigrations();
  }

  private registerBaselineMigrations(): void {
    // Baseline foundation migration
    this.registerDataMigration({
      id: 'migration-2.0.0',
      version: '2.0.0',
      name: 'M2 Intelligence AI Foundation v2.0.0 Schema',
      description: 'Initializes unified 17-layer foundation data structures and registry tables.',
      up: async () => {},
      down: async () => {},
    });

    // Baseline configuration transform
    this.registerConfigMigration({
      id: 'config-transform-v1-to-v2',
      targetComponentId: 'automation_engine',
      fromVersion: '1.0.0',
      toVersion: '2.0.0',
      transform: (oldConfig) => {
        return {
          ...oldConfig,
          dagExecutionEnabled: true,
          auditHashChainEnabled: true,
          maxParallelBatches: oldConfig.maxParallelBatches ?? 8,
        };
      },
      reverseTransform: (newConfig) => {
        const reverted = { ...newConfig };
        delete reverted.dagExecutionEnabled;
        delete reverted.auditHashChainEnabled;
        return reverted;
      },
    });
  }

  public registerDataMigration(step: DataMigrationStep): void {
    this.dataMigrations.set(step.version, step);
  }

  public registerConfigMigration(step: ConfigurationMigrationStep): void {
    this.configMigrations.set(step.id, step);
  }

  public getAppliedMigrations(): readonly string[] {
    return [...this.appliedMigrations];
  }

  public async recordCheckpoint(
    planId: string,
    stage: string,
    snapshotData: Record<string, unknown>
  ): Promise<MigrationCheckpoint> {
    const checkpoint: MigrationCheckpoint = {
      id: `chk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      planId,
      stage,
      timestamp: Date.now(),
      snapshotData,
      verified: true,
    };
    this.checkpoints.push(checkpoint);
    return checkpoint;
  }

  public getCheckpointsForPlan(planId: string): readonly MigrationCheckpoint[] {
    return this.checkpoints.filter((c) => c.planId === planId);
  }

  public async executeDataMigrations(
    targetVersion: string,
    planId: string,
    logger?: (msg: string) => void
  ): Promise<readonly string[]> {
    const logs: string[] = [];
    const step = this.dataMigrations.get(targetVersion);

    if (step) {
      logs.push(`Executing data migration for v${targetVersion}: ${step.name}`);
      logger?.(`Executing data migration for v${targetVersion}: ${step.name}`);

      const ctx: MigrationExecutionContext = {
        planId,
        targetVersion,
        isDryRun: false,
        log: (msg) => {
          logs.push(msg);
          logger?.(msg);
        },
        recordCheckpoint: async (checkpointName, state) => {
          const chk = await this.recordCheckpoint(planId, checkpointName, state);
          return chk.id;
        },
      };

      await step.up(ctx);

      if (!this.appliedMigrations.includes(targetVersion)) {
        this.appliedMigrations.push(targetVersion);
      }
      logs.push(`Data migration for v${targetVersion} committed successfully.`);
    } else {
      logs.push(`No explicit data schema migration required for v${targetVersion}.`);
    }

    return logs;
  }

  public async rollbackDataMigrations(
    targetVersion: string,
    planId: string,
    logger?: (msg: string) => void
  ): Promise<readonly string[]> {
    const logs: string[] = [];
    const step = this.dataMigrations.get(targetVersion);

    if (step) {
      logs.push(`Reverting data migration for v${targetVersion}: ${step.name}`);
      logger?.(`Reverting data migration for v${targetVersion}: ${step.name}`);

      const ctx: MigrationExecutionContext = {
        planId,
        targetVersion,
        isDryRun: false,
        log: (msg) => {
          logs.push(msg);
          logger?.(msg);
        },
        recordCheckpoint: async (checkpointName, state) => {
          const chk = await this.recordCheckpoint(planId, `rollback-${checkpointName}`, state);
          return chk.id;
        },
      };

      await step.down(ctx);

      const idx = this.appliedMigrations.indexOf(targetVersion);
      if (idx !== -1) {
        this.appliedMigrations.splice(idx, 1);
      }
      logs.push(`Data migration for v${targetVersion} cleanly reverted.`);
    }

    return logs;
  }

  public applyConfigTransform(
    targetComponentId: string,
    currentConfig: Record<string, unknown>,
    toVersion: string
  ): Record<string, unknown> {
    for (const step of this.configMigrations.values()) {
      if (step.targetComponentId === targetComponentId && step.toVersion === toVersion) {
        return step.transform(currentConfig);
      }
    }
    return currentConfig;
  }
}
