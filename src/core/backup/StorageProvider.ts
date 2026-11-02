/**
 * M2 Intelligence AI - Phase 14: Storage & Provider Adapters
 * 
 * Provides storage capability detection, quota calculation,
 * and device storage export/import adapters.
 */

import type {
  BackupPackage,
  ExportResult,
  IDeviceStorageAdapter,
  StorageCapabilityProfile,
  StorageProviderType,
} from '../contracts/backup_restore.js';

/**
 * Universal in-memory storage adapter for sandboxed & test environments
 */
export class MemoryStorageAdapter implements IDeviceStorageAdapter {
  public readonly providerType: StorageProviderType = 'memory';
  private readonly store: Map<string, BackupPackage> = new Map();
  private readonly quotaLimitBytes: number;

  constructor(quotaLimitBytes: number = 250 * 1024 * 1024) { // 250 MB simulated default
    this.quotaLimitBytes = quotaLimitBytes;
  }

  public async getCapabilities(): Promise<StorageCapabilityProfile> {
    let usedBytes = 0;
    for (const pkg of this.store.values()) {
      usedBytes += pkg.manifest.totalSizeBytes;
    }

    return {
      providerType: this.providerType,
      providerName: 'M2 Secure Volatile In-Memory Storage',
      isAvailable: true,
      isOfflineCapable: true,
      supportsStreaming: true,
      totalSpaceBytes: this.quotaLimitBytes,
      usedSpaceBytes: usedBytes,
      availableSpaceBytes: Math.max(0, this.quotaLimitBytes - usedBytes),
    };
  }

  public async writeBackupPackage(pkg: BackupPackage): Promise<ExportResult> {
    const caps = await this.getCapabilities();
    if (pkg.manifest.totalSizeBytes > caps.availableSpaceBytes) {
      return {
        success: false,
        destinationId: `mem://${pkg.manifest.packageId}`,
        exportedBytes: 0,
        exportedAt: Date.now(),
        filePathOrKey: '',
        error: `Insufficient storage quota. Required: ${pkg.manifest.totalSizeBytes} bytes, Available: ${caps.availableSpaceBytes} bytes.`,
      };
    }

    this.store.set(pkg.manifest.packageId, pkg);

    return {
      success: true,
      destinationId: `mem://${pkg.manifest.packageId}`,
      exportedBytes: pkg.manifest.totalSizeBytes,
      exportedAt: Date.now(),
      filePathOrKey: `mem://storage/packages/${pkg.manifest.packageId}.m2pkg`,
    };
  }

  public async readBackupPackage(packageIdOrPath: string): Promise<BackupPackage> {
    const id = packageIdOrPath.replace(/^mem:\/\/(storage\/packages\/)?/, '').replace(/\.m2pkg$/, '');
    const pkg = this.store.get(id);
    if (!pkg) {
      throw new Error(`Package '${packageIdOrPath}' not found in memory storage.`);
    }
    return pkg;
  }

  public async listAvailablePackages(): Promise<readonly { packageId: string; sizeBytes: number; modifiedAt: number }[]> {
    return Array.from(this.store.values()).map((p) => ({
      packageId: p.manifest.packageId,
      sizeBytes: p.manifest.totalSizeBytes,
      modifiedAt: p.manifest.createdAt,
    }));
  }

  public async deletePackage(packageId: string): Promise<boolean> {
    return this.store.delete(packageId);
  }
}

/**
 * Local Storage Adapter for persistent browser storage
 */
export class LocalStorageAdapter implements IDeviceStorageAdapter {
  public readonly providerType: StorageProviderType = 'device_local';
  private readonly keyPrefix: string = 'm2_backup_pkg_';

  public async getCapabilities(): Promise<StorageCapabilityProfile> {
    let usedBytes = 0;
    const isAvailable = typeof localStorage !== 'undefined';

    if (isAvailable) {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(this.keyPrefix)) {
            const val = localStorage.getItem(key);
            usedBytes += val ? val.length * 2 : 0;
          }
        }
      } catch {
        // Quota check ignored
      }
    }

    const totalEstimated = 10 * 1024 * 1024; // 10MB approx browser localStorage quota
    return {
      providerType: this.providerType,
      providerName: 'Browser Local Storage',
      isAvailable,
      isOfflineCapable: true,
      supportsStreaming: false,
      totalSpaceBytes: totalEstimated,
      usedSpaceBytes: usedBytes,
      availableSpaceBytes: Math.max(0, totalEstimated - usedBytes),
    };
  }

  public async writeBackupPackage(pkg: BackupPackage): Promise<ExportResult> {
    try {
      const serialized = JSON.stringify(pkg);
      const key = `${this.keyPrefix}${pkg.manifest.packageId}`;
      localStorage.setItem(key, serialized);

      return {
        success: true,
        destinationId: `local://${pkg.manifest.packageId}`,
        exportedBytes: serialized.length,
        exportedAt: Date.now(),
        filePathOrKey: key,
      };
    } catch (err) {
      return {
        success: false,
        destinationId: `local://${pkg.manifest.packageId}`,
        exportedBytes: 0,
        exportedAt: Date.now(),
        filePathOrKey: '',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  public async readBackupPackage(packageIdOrPath: string): Promise<BackupPackage> {
    const id = packageIdOrPath.replace(/^local:\/\//, '').replace(/^m2_backup_pkg_/, '');
    const key = `${this.keyPrefix}${id}`;
    const raw = localStorage.getItem(key);
    if (!raw) {
      throw new Error(`Package '${packageIdOrPath}' not found in local storage.`);
    }
    return JSON.parse(raw) as BackupPackage;
  }

  public async listAvailablePackages(): Promise<readonly { packageId: string; sizeBytes: number; modifiedAt: number }[]> {
    if (typeof localStorage === 'undefined') return [];
    const results: { packageId: string; sizeBytes: number; modifiedAt: number }[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.keyPrefix)) {
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const pkg = JSON.parse(raw) as BackupPackage;
            results.push({
              packageId: pkg.manifest.packageId,
              sizeBytes: raw.length,
              modifiedAt: pkg.manifest.createdAt,
            });
          }
        } catch {
          // Skip corrupt records
        }
      }
    }
    return results;
  }

  public async deletePackage(packageId: string): Promise<boolean> {
    const key = `${this.keyPrefix}${packageId}`;
    if (localStorage.getItem(key)) {
      localStorage.removeItem(key);
      return true;
    }
    return false;
  }
}

/**
 * Portable device filesystem export adapter (generates download blobs or reads file streams)
 */
export class DeviceFileStorageAdapter implements IDeviceStorageAdapter {
  public readonly providerType: StorageProviderType = 'filesystem_download';
  private readonly inMemoryCache: Map<string, BackupPackage> = new Map();

  public async getCapabilities(): Promise<StorageCapabilityProfile> {
    return {
      providerType: this.providerType,
      providerName: 'Device File Storage & Download Stream',
      isAvailable: true,
      isOfflineCapable: true,
      supportsStreaming: true,
      totalSpaceBytes: 1024 * 1024 * 1024, // 1 GB simulated available filesystem space
      usedSpaceBytes: 0,
      availableSpaceBytes: 1024 * 1024 * 1024,
    };
  }

  public async writeBackupPackage(pkg: BackupPackage): Promise<ExportResult> {
    const serialized = JSON.stringify(pkg, null, 2);
    this.inMemoryCache.set(pkg.manifest.packageId, pkg);

    // If running in browser with document available, trigger portable .m2pkg download
    if (typeof document !== 'undefined' && document.createElement) {
      try {
        const blob = new Blob([serialized], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${pkg.manifest.packageId}.m2pkg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch {
        // Fall back to virtual export
      }
    }

    return {
      success: true,
      destinationId: `file://${pkg.manifest.packageId}.m2pkg`,
      exportedBytes: serialized.length,
      exportedAt: Date.now(),
      filePathOrKey: `${pkg.manifest.packageId}.m2pkg`,
    };
  }

  public async readBackupPackage(packageIdOrPath: string): Promise<BackupPackage> {
    const pkg = this.inMemoryCache.get(packageIdOrPath);
    if (!pkg) {
      throw new Error(`Device file '${packageIdOrPath}' not available in active session cache.`);
    }
    return pkg;
  }

  public async listAvailablePackages(): Promise<readonly { packageId: string; sizeBytes: number; modifiedAt: number }[]> {
    return Array.from(this.inMemoryCache.values()).map((p) => ({
      packageId: p.manifest.packageId,
      sizeBytes: p.manifest.totalSizeBytes,
      modifiedAt: p.manifest.createdAt,
    }));
  }

  public async deletePackage(packageId: string): Promise<boolean> {
    return this.inMemoryCache.delete(packageId);
  }
}
