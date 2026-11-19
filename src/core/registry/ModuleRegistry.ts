/**
 * M2 Master Authoritative Module Registry
 * Manages portable, reusable add-on modules (e.g., m2UniversalChildTrackingModule):
 * - Separates internalId from user-facing displayName
 * - Tracks semantic version, compatibility range, dependencies, and integrity checksum
 * - Supports JSON manifest & ZIP package import/registration
 * - Supports semantic version upgrades, configuration migration, and rollback compatibility
 */

import type { ModuleManifest } from '../../modules/m2-universal-child-tracking/contracts.js';
import type { ConnectorManifest } from '../../modules/m2-child-tracking-connector/contracts.js';
import {
  importModuleFromJson,
  importModuleFromZip,
} from '../../modules/m2-universal-child-tracking/packaging/ModulePackageBuilder.js';

export type AnyPortableManifest = ModuleManifest | ConnectorManifest;

export interface RegisteredPortableModule {
  readonly internalId: string;
  readonly displayName: string;
  readonly activeVersion: string;
  readonly manifest: AnyPortableManifest;
  readonly installedAt: number;
  readonly updatedAt: number;
  readonly history: readonly {
    readonly version: string;
    readonly installedAt: number;
    readonly action: 'registered' | 'upgraded' | 'rolled_back' | 'imported';
  }[];
}

export class ModuleRegistry {
  private static instance: ModuleRegistry;
  private readonly modules: Map<string, RegisteredPortableModule> = new Map();
  private readonly listeners: Set<(modules: readonly RegisteredPortableModule[]) => void> = new Set();

  private constructor() {}

  public static getInstance(): ModuleRegistry {
    if (!ModuleRegistry.instance) {
      ModuleRegistry.instance = new ModuleRegistry();
    }
    return ModuleRegistry.instance;
  }

  public registerModule(
    manifest: AnyPortableManifest,
    action: 'registered' | 'imported' = 'registered'
  ): RegisteredPortableModule {
    const existing = this.modules.get(manifest.internalId);
    const now = Date.now();
    const record: RegisteredPortableModule = {
      internalId: manifest.internalId,
      displayName: manifest.displayName,
      activeVersion: manifest.version,
      manifest,
      installedAt: existing?.installedAt || now,
      updatedAt: now,
      history: [
        ...(existing?.history || []),
        { version: manifest.version, installedAt: now, action },
      ],
    };
    this.modules.set(manifest.internalId, record);
    this.notify();
    return record;
  }

  public getModule(internalId: string): RegisteredPortableModule | undefined {
    return this.modules.get(internalId);
  }

  public listModules(): readonly RegisteredPortableModule[] {
    return Array.from(this.modules.values());
  }

  public upgradeModule(
    internalId: string,
    targetManifest: ModuleManifest
  ): { success: boolean; record?: RegisteredPortableModule; error?: string } {
    const existing = this.modules.get(internalId);
    if (!existing) {
      return { success: false, error: `Module '${internalId}' is not registered.` };
    }
    if (!/^\d+\.\d+\.\d+$/.test(targetManifest.version)) {
      return { success: false, error: `Invalid semantic version '${targetManifest.version}'.` };
    }

    const now = Date.now();
    const updated: RegisteredPortableModule = {
      ...existing,
      activeVersion: targetManifest.version,
      manifest: targetManifest,
      updatedAt: now,
      history: [
        ...existing.history,
        { version: targetManifest.version, installedAt: now, action: 'upgraded' },
      ],
    };
    this.modules.set(internalId, updated);
    this.notify();
    return { success: true, record: updated };
  }

  public rollbackModule(
    internalId: string,
    targetVersion?: string
  ): { success: boolean; record?: RegisteredPortableModule; error?: string } {
    const existing = this.modules.get(internalId);
    if (!existing) {
      return { success: false, error: `Module '${internalId}' is not registered.` };
    }

    const rollbackList = 'rollbackVersions' in existing.manifest ? existing.manifest.rollbackVersions : [];
    const rollbackTarget =
      targetVersion ||
      rollbackList[0] ||
      (existing.history.length > 1 ? existing.history[existing.history.length - 2].version : undefined);

    if (!rollbackTarget) {
      return { success: false, error: `No compatible rollback version declared for '${internalId}'.` };
    }

    const now = Date.now();
    const rolled: RegisteredPortableModule = {
      ...existing,
      activeVersion: rollbackTarget,
      manifest: {
        ...existing.manifest,
        version: rollbackTarget,
      },
      updatedAt: now,
      history: [
        ...existing.history,
        { version: rollbackTarget, installedAt: now, action: 'rolled_back' },
      ],
    };
    this.modules.set(internalId, rolled);
    this.notify();
    return { success: true, record: rolled };
  }

  public async importFromJsonManifest(rawJson: string): Promise<{
    success: boolean;
    record?: RegisteredPortableModule;
    errors: string[];
  }> {
    const check = await importModuleFromJson(rawJson);
    if (!check.valid || !check.manifest) {
      return { success: false, errors: check.errors };
    }
    const record = this.registerModule(check.manifest, 'imported');
    return { success: true, record, errors: [] };
  }

  public async importFromZipPackage(zipData: Uint8Array | ArrayBuffer): Promise<{
    success: boolean;
    record?: RegisteredPortableModule;
    filesFound: string[];
    errors: string[];
  }> {
    const check = await importModuleFromZip(zipData);
    if (!check.valid || !check.manifest) {
      return { success: false, filesFound: check.filesFound, errors: check.errors };
    }
    const record = this.registerModule(check.manifest, 'imported');
    return { success: true, record, filesFound: check.filesFound, errors: [] };
  }

  public subscribe(listener: (modules: readonly RegisteredPortableModule[]) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const all = this.listModules();
    for (const l of this.listeners) {
      try {
        l(all);
      } catch {
        // isolate subscriber errors
      }
    }
  }
}
