/**
 * M2 Intelligence AI - Phase 14: Settings Backup & Restore Service
 * 
 * Clean backend/service interface specifically designed for future UI exposure under:
 * Settings
 * -> Backup & Restore
 *    -> Create Backup
 *    -> Export Backup Package
 *    -> Import Backup Package
 *    -> Restore
 *    -> Backup History
 */

import type { EngineContext } from '../contracts/engine.js';
import type {
  BackgroundJobProgress,
  BackupComponentCategory,
  BackupHistoryEntry,
  BackupIntegrityCheckResult,
  BackupPackage,
  BackupScopeType,
  CreateBackupRequest,
  ExportBackupRequest,
  ExportResult,
  IDeviceStorageAdapter,
  ImportBackupRequest,
  ImportResult,
  ISettingsBackupRestoreService,
  RestoreExecutionResult,
  RestorePlan,
  RestoreRequest,
  StorageCapabilityProfile,
  StorageProviderType,
} from '../contracts/backup_restore.js';
import { BackupHistoryRegistry } from './BackupHistoryRegistry.js';
import { BackupJobManager } from './BackupJobManager.js';
import { BackupPackageBuilder } from './BackupPackageBuilder.js';
import { DisasterRecoveryManager } from './DisasterRecoveryManager.js';
import { RestorePlanner } from './RestorePlanner.js';
import { RestorePreValidator } from './RestorePreValidator.js';
import {
  DeviceFileStorageAdapter,
  LocalStorageAdapter,
  MemoryStorageAdapter,
} from './StorageProvider.js';

export class SettingsBackupRestoreService implements ISettingsBackupRestoreService {
  private readonly context?: EngineContext;
  private readonly packageBuilder: BackupPackageBuilder;
  private readonly planner: RestorePlanner;
  private readonly preValidator: RestorePreValidator;
  private readonly recoveryManager: DisasterRecoveryManager;
  private readonly jobManager: BackupJobManager;
  private readonly historyRegistry: BackupHistoryRegistry;

  private readonly packageStore: Map<string, BackupPackage> = new Map();
  private readonly storageAdapters: Map<StorageProviderType, IDeviceStorageAdapter> = new Map();

  constructor(
    context?: EngineContext,
    jobManager?: BackupJobManager,
    historyRegistry?: BackupHistoryRegistry
  ) {
    this.context = context;
    this.packageBuilder = new BackupPackageBuilder();
    this.planner = new RestorePlanner();
    this.preValidator = new RestorePreValidator(context);
    this.recoveryManager = new DisasterRecoveryManager(context);
    this.jobManager = jobManager || new BackupJobManager();
    this.historyRegistry = historyRegistry || new BackupHistoryRegistry();

    // Register storage adapters
    this.storageAdapters.set('memory', new MemoryStorageAdapter());
    this.storageAdapters.set('device_local', new LocalStorageAdapter());
    this.storageAdapters.set('filesystem_download', new DeviceFileStorageAdapter());
  }

  /**
   * Settings -> Backup & Restore -> Create Backup
   */
  public async createBackup(
    request: CreateBackupRequest,
    onProgress?: (progress: BackgroundJobProgress) => void
  ): Promise<BackupPackage> {
    const { jobId, abortSignal } = this.jobManager.createJob('backup', 18);
    let unsubscribe: (() => void) | undefined;
    if (onProgress) {
      unsubscribe = this.jobManager.subscribeProgress(jobId, onProgress);
    }

    try {
      this.jobManager.updateProgress(jobId, { status: 'running', percent: 10, currentStage: 'INITIALIZING' });

      if (abortSignal.aborted) {
        throw new Error('Backup creation cancelled by user.');
      }

      this.jobManager.updateProgress(jobId, { percent: 35, currentStage: 'EXTRACTING_ENGINE_STATES' });

      const pkg = await this.packageBuilder.createPackage({
        label: request.label,
        scope: request.scope,
        selectedComponents: request.selectedComponents,
        encryption: request.encryption,
        context: this.context,
        coreVersion: this.context?.coreVersion,
      });

      this.jobManager.updateProgress(jobId, { percent: 80, currentStage: 'COMPUTING_CHECKSUMS' });

      if (abortSignal.aborted) {
        throw new Error('Backup creation cancelled by user.');
      }

      // Store in active package store
      this.packageStore.set(pkg.manifest.packageId, pkg);

      // Record in history
      this.historyRegistry.recordEntry({
        packageId: pkg.manifest.packageId,
        label: pkg.manifest.label,
        operation: 'backup_created',
        scope: pkg.manifest.scope,
        sizeBytes: pkg.manifest.totalSizeBytes,
        itemsCount: pkg.manifest.totalItems,
        success: true,
      });

      this.jobManager.updateProgress(jobId, {
        status: 'completed',
        percent: 100,
        currentStage: 'COMPLETED',
        processedItems: pkg.manifest.totalItems,
      });

      this.context?.emitEvent({
        id: `evt-bak-${Date.now()}`,
        engineId: 'backup_restore_rollback',
        eventType: 'BACKUP_PACKAGE_CREATED',
        payload: { packageId: pkg.manifest.packageId, scope: pkg.manifest.scope, size: pkg.manifest.totalSizeBytes },
        timestamp: Date.now(),
      });

      return pkg;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      this.jobManager.updateProgress(jobId, {
        status: abortSignal.aborted ? 'cancelled' : 'failed',
        error: errorMsg,
      });
      throw err;
    } finally {
      if (unsubscribe) unsubscribe();
    }
  }

  /**
   * Settings -> Backup & Restore -> Export Backup Package
   */
  public async exportBackupPackage(request: ExportBackupRequest): Promise<ExportResult> {
    const pkg = this.packageStore.get(request.packageId);
    if (!pkg) {
      throw new Error(`Backup package '${request.packageId}' not found in active store.`);
    }

    const providerType = request.destinationProvider || 'memory';
    const adapter = this.storageAdapters.get(providerType);
    if (!adapter) {
      throw new Error(`Storage provider adapter '${providerType}' is not registered.`);
    }

    const result = await adapter.writeBackupPackage(pkg);

    if (result.success) {
      this.historyRegistry.recordEntry({
        packageId: pkg.manifest.packageId,
        label: pkg.manifest.label,
        operation: 'package_exported',
        scope: pkg.manifest.scope,
        sizeBytes: result.exportedBytes,
        itemsCount: pkg.manifest.totalItems,
        success: true,
        details: { destinationId: result.destinationId },
      });
    }

    return result;
  }

  /**
   * Settings -> Backup & Restore -> Import Backup Package
   */
  public async importBackupPackage(request: ImportBackupRequest): Promise<ImportResult> {
    try {
      let pkg: BackupPackage;
      let rawBytes = 0;

      if (typeof request.rawPackage === 'string') {
        rawBytes = request.rawPackage.length;
        pkg = JSON.parse(request.rawPackage) as BackupPackage;
      } else {
        pkg = request.rawPackage;
        rawBytes = JSON.stringify(pkg).length;
      }

      // Pre-validate before accepting into storage
      const validation = await this.preValidator.validateIntegrity(pkg);
      if (!validation.valid) {
        throw new Error(`Imported package validation failed: ${validation.issues.join('; ')}`);
      }

      this.packageStore.set(pkg.manifest.packageId, pkg);

      this.historyRegistry.recordEntry({
        packageId: pkg.manifest.packageId,
        label: pkg.manifest.label,
        operation: 'package_imported',
        scope: pkg.manifest.scope,
        sizeBytes: pkg.manifest.totalSizeBytes,
        itemsCount: pkg.manifest.totalItems,
        success: true,
      });

      return {
        success: true,
        packageId: pkg.manifest.packageId,
        importedBytes: rawBytes,
        importedPackage: pkg,
      };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      return {
        success: false,
        packageId: 'unknown',
        importedBytes: 0,
        error: errorMsg,
      };
    }
  }

  /**
   * Settings -> Backup & Restore -> Plan / Preview Restore
   */
  public async planRestore(
    packageId: string,
    options?: {
      scope?: BackupScopeType;
      selectedComponents?: readonly BackupComponentCategory[];
    }
  ): Promise<RestorePlan> {
    const pkg = this.packageStore.get(packageId);
    if (!pkg) {
      throw new Error(`Package '${packageId}' not found.`);
    }

    return this.planner.plan(pkg, {
      scope: options?.scope,
      selectedComponents: options?.selectedComponents as any,
      currentCoreVersion: this.context?.coreVersion,
    });
  }

  /**
   * Settings -> Backup & Restore -> Restore
   */
  public async restore(
    request: RestoreRequest,
    onProgress?: (progress: BackgroundJobProgress) => void
  ): Promise<RestoreExecutionResult> {
    const pkg = this.packageStore.get(request.packageId);
    if (!pkg) {
      throw new Error(`Package '${request.packageId}' not found.`);
    }

    const plan = this.planner.plan(pkg, {
      scope: request.scope,
      selectedComponents: request.selectedComponents,
      currentCoreVersion: this.context?.coreVersion,
    });

    const { jobId, abortSignal } = this.jobManager.createJob('restore', plan.targetComponents.length);
    let unsubscribe: (() => void) | undefined;
    if (onProgress) {
      unsubscribe = this.jobManager.subscribeProgress(jobId, onProgress);
    }

    try {
      this.jobManager.updateProgress(jobId, { status: 'running', percent: 10, currentStage: 'VALIDATING' });

      const result = await this.recoveryManager.executeRestore(plan, pkg, {
        passphrase: request.encryptionPassphrase,
        approvalConfirmed: request.approvalConfirmed,
        abortSignal,
        log: (msg) => {
          this.jobManager.updateProgress(jobId, { currentStage: msg });
        },
      });

      this.historyRegistry.recordEntry({
        packageId: pkg.manifest.packageId,
        label: pkg.manifest.label,
        operation: result.rolledBack ? 'restore_rolled_back' : 'restore_executed',
        scope: plan.targetScope,
        sizeBytes: pkg.manifest.totalSizeBytes,
        itemsCount: pkg.manifest.totalItems,
        success: result.success,
        details: { checkpoints: result.checkpoints.length, rolledBack: result.rolledBack },
      });

      this.jobManager.updateProgress(jobId, {
        status: result.success ? 'completed' : 'failed',
        percent: 100,
        currentStage: result.success ? 'RESTORE_COMPLETED' : 'ROLLED_BACK_TO_SAFETY',
      });

      return result;
    } finally {
      if (unsubscribe) unsubscribe();
    }
  }

  /**
   * Settings -> Backup & Restore -> Backup History
   */
  public async getBackupHistory(): Promise<readonly BackupHistoryEntry[]> {
    return this.historyRegistry.getHistory();
  }

  public async getStorageCapabilities(): Promise<readonly StorageCapabilityProfile[]> {
    const profiles: StorageCapabilityProfile[] = [];
    for (const adapter of this.storageAdapters.values()) {
      profiles.push(await adapter.getCapabilities());
    }
    return profiles;
  }

  public async validatePackage(packageIdOrPkg: string | BackupPackage): Promise<BackupIntegrityCheckResult> {
    const pkg =
      typeof packageIdOrPkg === 'string'
        ? this.packageStore.get(packageIdOrPkg)
        : packageIdOrPkg;

    if (!pkg) {
      throw new Error(`Package not found for validation.`);
    }

    return this.preValidator.validateIntegrity(pkg);
  }

  public async cancelCurrentJob(jobId: string): Promise<boolean> {
    return this.jobManager.cancelJob(jobId);
  }

  public getPackage(packageId: string): BackupPackage | undefined {
    return this.packageStore.get(packageId);
  }

  public registerPackage(pkg: BackupPackage): void {
    this.packageStore.set(pkg.manifest.packageId, pkg);
  }
}
