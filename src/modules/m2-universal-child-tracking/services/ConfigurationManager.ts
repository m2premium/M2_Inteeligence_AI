/**
 * Configuration Manager for M2 Universal Child Tracking Module
 * Handles schema validation, namespaced persistence, central API provider resolution,
 * and automatic configuration migration across semantic versions.
 */

import type {
  CentralApiEndpointProvider,
  IdentityAdapter,
  ModuleStorageAdapter,
  TrackingModuleConfiguration,
} from '../contracts.js';
import {
  createDefaultConfiguration,
  migrateConfiguration,
  validateConfiguration,
} from '../schema.js';

export class BrowserOrMemoryStorageAdapter implements ModuleStorageAdapter {
  private readonly memoryFallback = new Map<string, string>();
  private readonly prefix: string;

  constructor(namespace = 'default') {
    this.prefix = `m2_uctm_${namespace}_`;
  }

  public getItem(key: string): string | null {
    const fullKey = this.prefix + key;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(fullKey);
      }
    } catch {
      // fallback to memory
    }
    return this.memoryFallback.get(fullKey) ?? null;
  }

  public setItem(key: string, value: string): void {
    const fullKey = this.prefix + key;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(fullKey, value);
        return;
      }
    } catch {
      // fallback to memory
    }
    this.memoryFallback.set(fullKey, value);
  }

  public removeItem(key: string): void {
    const fullKey = this.prefix + key;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(fullKey);
      }
    } catch {
      // ignore
    }
    this.memoryFallback.delete(fullKey);
  }
}

export class ConfigurationManager {
  private readonly storage: ModuleStorageAdapter;
  private readonly endpointProvider?: CentralApiEndpointProvider;
  private readonly identityAdapter?: IdentityAdapter;
  private config: TrackingModuleConfiguration;
  private readonly CONFIG_KEY = 'configuration_v1';

  constructor(
    storage: ModuleStorageAdapter,
    endpointProvider?: CentralApiEndpointProvider,
    identityAdapter?: IdentityAdapter
  ) {
    this.storage = storage;
    this.endpointProvider = endpointProvider;
    this.identityAdapter = identityAdapter;
    this.config = this.loadOrInitialize();
  }

  private loadOrInitialize(): TrackingModuleConfiguration {
    const resolvedEndpoint = this.endpointProvider?.resolveDefaultEndpoint() || '/api/tracking';
    const resolvedProviderId = this.endpointProvider?.getProviderId() || 'm2_child_tracking_api';

    const identityOverrides: Partial<TrackingModuleConfiguration> = this.identityAdapter
      ? {
          appId: this.identityAdapter.getApplicationId(),
          appName: this.identityAdapter.getApplicationName(),
          appClassification: this.identityAdapter.getApplicationClassification(),
          tenantId: this.identityAdapter.getTenantId(),
          familyId: this.identityAdapter.getFamilyId(),
          childId: this.identityAdapter.getChildId(),
          guardianId: this.identityAdapter.getGuardianId(),
          guardianRole: this.identityAdapter.getGuardianRole(),
          deviceId: this.identityAdapter.getDeviceId(),
          platform: this.identityAdapter.getPlatform(),
        }
      : {};

    const raw = this.storage.getItem(this.CONFIG_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        const migrated = migrateConfiguration(parsed);
        return {
          ...migrated,
          apiEndpoint: migrated.apiEndpoint || resolvedEndpoint,
          providerId: migrated.providerId || resolvedProviderId,
          // Keep explicit identity adapter bindings fresh if injected
          ...(this.identityAdapter ? identityOverrides : {}),
        };
      } catch {
        // corrupted config falls back cleanly
      }
    }

    return createDefaultConfiguration({
      apiEndpoint: resolvedEndpoint,
      providerId: resolvedProviderId,
      ...identityOverrides,
    });
  }

  public getConfiguration(): TrackingModuleConfiguration {
    return { ...this.config };
  }

  public updateAndSave(
    patch: Partial<TrackingModuleConfiguration>
  ): { success: boolean; config: TrackingModuleConfiguration; errors: string[] } {
    const nextConfig: TrackingModuleConfiguration = {
      ...this.config,
      ...patch,
      retentionPolicy: patch.retentionPolicy
        ? { ...this.config.retentionPolicy, ...patch.retentionPolicy }
        : this.config.retentionPolicy,
      updatedAt: Date.now(),
    };

    const validation = validateConfiguration(nextConfig);
    if (!validation.valid) {
      return {
        success: false,
        config: this.config,
        errors: validation.errors,
      };
    }

    this.config = nextConfig;
    this.storage.setItem(this.CONFIG_KEY, JSON.stringify(this.config));
    return {
      success: true,
      config: { ...this.config },
      errors: [],
    };
  }

  public resetToDefault(): TrackingModuleConfiguration {
    this.storage.removeItem(this.CONFIG_KEY);
    this.config = this.loadOrInitialize();
    return { ...this.config };
  }
}
