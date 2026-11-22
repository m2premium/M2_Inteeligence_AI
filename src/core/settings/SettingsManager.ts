/**
 * M2 Intelligence AI - Phase 22: Settings Manager
 * Encapsulates the 9 core settings categories within the drawer interaction model.
 */

import { MasterAuthClient } from '../security/MasterAuthClient.js';

export interface SystemSettings {
  // 1. AI & Intelligence
  aiModelTier: 'standard' | 'deep_reasoning' | 'fast_flash';
  inferenceTemperature: number;
  reasoningDepth: 'concise' | 'balanced' | 'comprehensive';
  enableNeuralEmbeddingCache: boolean;
  assistantGender: 'female' | 'male' | 'neutral';
  defaultVoiceName: 'Kore' | 'Zephyr';
  sendOnEnter: boolean;

  // 2. Memory & Learning
  autoSummarizeLongChats: boolean;
  workingMemoryPruning: boolean;
  maxEpisodicTurns: number;
  continuousAdaptiveLearning: boolean;

  // 3. Knowledge & Research
  multiSourceCrossChecking: boolean;
  minCitationsRequired: number;
  enableLiveWebGrounding: boolean;
  continuousBackgroundResearch: boolean;
  researchIntervalMinutes: number;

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
  autoApplyUpdates: boolean;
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
  assistantGender: 'female',
  defaultVoiceName: 'Kore',
  sendOnEnter: false,

  autoSummarizeLongChats: true,
  workingMemoryPruning: true,
  maxEpisodicTurns: 30,
  continuousAdaptiveLearning: true,

  multiSourceCrossChecking: true,
  minCitationsRequired: 2,
  enableLiveWebGrounding: true,
  continuousBackgroundResearch: true,
  researchIntervalMinutes: 15,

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
  autoApplyUpdates: true,
  zeroDowntimeMigration: true,
  allowCanaryPreviewFeatures: false,

  strictPolicyVerification: true,
  cryptographicProvenanceBadges: true,
  redactSensitivesInDiagnostics: true,

  systemVersion: '2.4.0 (Continuous Intelligence)',
  architectureTier: 'Complete 24-Layer Autonomous System',
  totalEngineLayers: 24,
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
          const parsed = JSON.parse(raw);
          return {
            ...DEFAULT_SETTINGS,
            ...parsed,
            assistantGender:
              parsed?.assistantGender === 'male' || parsed?.assistantGender === 'neutral'
                ? parsed.assistantGender
                : 'female',
            defaultVoiceName:
              parsed?.defaultVoiceName === 'Kore' || parsed?.defaultVoiceName === 'Zephyr'
                ? parsed.defaultVoiceName
                : 'Kore',
            sendOnEnter: typeof parsed?.sendOnEnter === 'boolean' ? parsed.sendOnEnter : false,
          };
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
    const normalizedPartial: Partial<SystemSettings> = { ...partial };
    if (
      normalizedPartial.defaultVoiceName &&
      normalizedPartial.defaultVoiceName !== 'Kore' &&
      normalizedPartial.defaultVoiceName !== 'Zephyr'
    ) {
      normalizedPartial.defaultVoiceName = 'Kore';
    }
    this.settings = { ...this.settings, ...normalizedPartial };
    this.saveSettings();
    this.syncContinuousIntelligenceConfig(normalizedPartial);
  }

  private syncContinuousIntelligenceConfig(partial: Partial<SystemSettings>): void {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    const keys = [
      'continuousAdaptiveLearning',
      'continuousBackgroundResearch',
      'autoCheckForUpdates',
      'autoApplyUpdates',
      'researchIntervalMinutes',
    ];
    if (!keys.some((k) => k in partial)) return;

    const authHeaders = MasterAuthClient.getInstance().getAuthHeaders();
    if (!authHeaders.Authorization) return;

    fetch('/api/intelligence/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({
        adaptiveLearningEnabled: this.settings.continuousAdaptiveLearning,
        backgroundResearchEnabled: this.settings.continuousBackgroundResearch,
        autoUpdateEnabled: this.settings.autoCheckForUpdates,
        autoApplyUpdates: this.settings.autoApplyUpdates,
        researchIntervalMinutes: this.settings.researchIntervalMinutes,
      }),
    }).catch(() => {});
  }

  public resetToDefaults(): void {
    this.settings = { ...DEFAULT_SETTINGS };
    this.saveSettings();
  }
}
