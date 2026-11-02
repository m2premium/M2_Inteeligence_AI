/**
 * M2 Intelligence AI - Phase 22: Settings Manager
 * Encapsulates the 9 core settings categories within the drawer interaction model.
 */

export interface SystemSettings {
  // 1. AI & Intelligence
  aiModelTier: 'standard' | 'deep_reasoning' | 'fast_flash';
  inferenceTemperature: number;
  reasoningDepth: 'concise' | 'balanced' | 'comprehensive';
  enableNeuralEmbeddingCache: boolean;

  // 2. Memory & Learning
  autoSummarizeLongChats: boolean;
  workingMemoryPruning: boolean;
  maxEpisodicTurns: number;

  // 3. Knowledge & Research
  multiSourceCrossChecking: boolean;
  minCitationsRequired: number;
  enableLiveWebGrounding: boolean;

  // 4. Tools & Permissions
  autonomousToolExecution: boolean;
  sandboxedExecutionMode: boolean;
  promptBeforeCodeExecution: boolean;

  // 5. Background Activity
  backgroundPackageBuilding: boolean;
  autoOfflineQueueSync: boolean;
  syncIntervalMinutes: number;

  // 6. Backup & Restore
  autoDifferentialBackup: boolean;
  backupRetentionDays: number;
  cloudVaultSync: boolean;

  // 7. Updates & Upgrades
  autoCheckForUpdates: boolean;
  zeroDowntimeMigration: boolean;
  allowCanaryPreviewFeatures: boolean;

  // 8. Security
  strictPolicyVerification: boolean;
  cryptographicProvenanceBadges: boolean;
  redactSensitivesInDiagnostics: boolean;

  // 9. About
  systemVersion: string;
  architectureTier: string;
  totalEngineLayers: number;
}

const SETTINGS_KEY = 'm2_settings_v1';

export const DEFAULT_SETTINGS: SystemSettings = {
  aiModelTier: 'deep_reasoning',
  inferenceTemperature: 0.7,
  reasoningDepth: 'balanced',
  enableNeuralEmbeddingCache: true,

  autoSummarizeLongChats: true,
  workingMemoryPruning: true,
  maxEpisodicTurns: 30,

  multiSourceCrossChecking: true,
  minCitationsRequired: 2,
  enableLiveWebGrounding: true,

  autonomousToolExecution: false,
  sandboxedExecutionMode: true,
  promptBeforeCodeExecution: true,

  backgroundPackageBuilding: true,
  autoOfflineQueueSync: true,
  syncIntervalMinutes: 5,

  autoDifferentialBackup: true,
  backupRetentionDays: 30,
  cloudVaultSync: false,

  autoCheckForUpdates: true,
  zeroDowntimeMigration: true,
  allowCanaryPreviewFeatures: false,

  strictPolicyVerification: true,
  cryptographicProvenanceBadges: true,
  redactSensitivesInDiagnostics: true,

  systemVersion: '2.2.0 (Phase 22 Final)',
  architectureTier: 'Complete 22-Layer Autonomous System',
  totalEngineLayers: 22,
};

export class SettingsManager {
  private static instance: SettingsManager;
  private settings: SystemSettings;
  private listeners: Set<(settings: SystemSettings) => void> = new Set();

  private constructor() {
    this.settings = this.loadSettings();
  }

  public static getInstance(): SettingsManager {
    if (!SettingsManager.instance) {
      SettingsManager.instance = new SettingsManager();
    }
    return SettingsManager.instance;
  }

  private loadSettings(): SystemSettings {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) {
          return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
        }
      }
    } catch (err) {
      console.warn('[SettingsManager] Failed to load settings:', err);
    }
    return { ...DEFAULT_SETTINGS };
  }

  private saveSettings(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
      }
      this.notify();
    } catch (err) {
      console.warn('[SettingsManager] Failed to save settings:', err);
    }
  }

  public subscribe(listener: (settings: SystemSettings) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const l of this.listeners) {
      try {
        l({ ...this.settings });
      } catch (err) {
        console.error('[SettingsManager] Listener error:', err);
      }
    }
  }

  public getSettings(): SystemSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<SystemSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.saveSettings();
  }

  public resetToDefaults(): void {
    this.settings = { ...DEFAULT_SETTINGS };
    this.saveSettings();
  }
}
