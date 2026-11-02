/**
 * M2 Intelligence AI - Global Version Registry
 * Tracks system version, engine/module version matrix across all 17 layers,
 * application project versions, and the active deprecation catalog.
 */

import type {
  ComponentVersionInfo,
  DeprecatedFeature,
} from '../contracts/update_upgrade.js';
import { SemVer } from './SemVer.js';
import { EngineRegistry } from '../registry/EngineRegistry.js';

export class GlobalVersionRegistry {
  private static instance: GlobalVersionRegistry;

  private systemVersion: string = '2.3.0';
  private appVersion: string = '2.3.0';
  private readonly components: Map<string, ComponentVersionInfo> = new Map();
  private readonly deprecations: DeprecatedFeature[] = [];

  private constructor() {
    this.initializeBaselineMatrix();
  }

  public static getInstance(): GlobalVersionRegistry {
    if (!GlobalVersionRegistry.instance) {
      GlobalVersionRegistry.instance = new GlobalVersionRegistry();
    }
    return GlobalVersionRegistry.instance;
  }

  private initializeBaselineMatrix(): void {
    // 1. Core platform version
    this.registerComponent({
      componentId: 'm2_core',
      componentType: 'core',
      name: 'M2 Intelligence AI Platform Core',
      version: this.systemVersion,
      semver: SemVer.parse(this.systemVersion),
      minSystemVersion: '1.0.0',
      supportedApiVersions: ['v1', 'v2'],
      dependencies: [],
    });

    // 2. Register all 22 Foundation Layers from EngineRegistry if available, or default to baseline
    const engineRegistry = EngineRegistry.getInstance();
    const allEngines = engineRegistry.getAllEngines();

    if (allEngines.length > 0) {
      for (const eng of allEngines) {
        this.registerComponent({
          componentId: eng.metadata.id,
          componentType: 'engine',
          name: eng.metadata.name,
          version: eng.metadata.version,
          semver: SemVer.parse(eng.metadata.version),
          layer: eng.metadata.layer,
          minSystemVersion: '1.0.0',
          supportedApiVersions: eng.metadata.supportedApiVersions,
          dependencies: eng.metadata.dependencies.map((d) => ({
            componentId: d,
            versionRange: '^1.0.0',
          })),
        });
      }
    } else {
      // Fallback matrix for all 22 foundation layers
      const foundationLayers = [
        { id: 'ai_core', name: 'AI Core Engine', layer: 1, ver: '2.0.0' },
        { id: 'neural_intelligence', name: 'Deep Neural Intelligence Engine', layer: 2, ver: '2.0.0' },
        { id: 'agent_engine', name: 'Agent Engine', layer: 3, ver: '2.0.0' },
        { id: 'knowledge_research', name: 'Knowledge & Research Engine', layer: 4, ver: '2.0.0' },
        { id: 'memory_engine', name: 'Memory Engine', layer: 5, ver: '2.0.0' },
        { id: 'tool_engine', name: 'Tool Engine', layer: 6, ver: '2.0.0' },
        { id: 'developer_app', name: 'Developer App Engineering Engine', layer: 7, ver: '2.0.0' },
        { id: 'build_package', name: 'Build & Package Engine', layer: 8, ver: '2.0.0' },
        { id: 'deployment_engine', name: 'Deployment Engine', layer: 9, ver: '2.0.0' },
        { id: 'automation_engine', name: 'Automation & Workflow Engine', layer: 10, ver: '2.0.0' },
        { id: 'permissions_policy', name: 'Permissions & Policy Engine', layer: 11, ver: '2.0.0' },
        { id: 'verification_testing', name: 'Verification & Testing Engine', layer: 12, ver: '2.0.0' },
        { id: 'error_recovery', name: 'Error, Recovery & Self-Healing Engine', layer: 13, ver: '2.0.0' },
        { id: 'update_upgrade', name: 'Update, Upgrade, Version & Migration Engine', layer: 14, ver: '2.0.0' },
        { id: 'version_migration', name: 'Version & Migration Manager', layer: 15, ver: '2.0.0' },
        { id: 'backup_restore_rollback', name: 'Backup, Restore & Rollback Engine', layer: 16, ver: '2.0.0' },
        { id: 'chat_ui', name: 'Chat UI Interface', layer: 17, ver: '2.0.0' },
        { id: 'multimodal_intelligence', name: 'Multimodal Intelligence Engine', layer: 18, ver: '2.0.0' },
        { id: 'visualization_engine', name: 'Visualization Engine', layer: 19, ver: '2.0.0' },
        { id: 'universal_api_engine', name: 'Universal API Integration Engine', layer: 20, ver: '2.0.0' },
        { id: 'core_orchestrator', name: 'Core Orchestrator Engine', layer: 21, ver: '2.0.0' },
        { id: 'optimization_engine', name: 'Performance & Resource Optimization Engine', layer: 22, ver: '2.0.0' },
      ];

      for (const layer of foundationLayers) {
        this.registerComponent({
          componentId: layer.id,
          componentType: 'engine',
          name: layer.name,
          version: layer.ver,
          semver: SemVer.parse(layer.ver),
          layer: layer.layer,
          minSystemVersion: '1.0.0',
          supportedApiVersions: ['v1', 'v2'],
          dependencies: [],
        });
      }
    }

    // Default deprecation notices for legacy v1 contracts
    this.registerDeprecation({
      featureName: 'LegacyStringWorkflowDefinition',
      deprecatedInVersion: '2.0.0',
      sunsetInVersion: '3.0.0',
      replacement: 'WorkflowDefinitionV2 with structured steps & dependencies',
    });
    this.registerDeprecation({
      featureName: 'SynchronousUnsandboxedTools',
      deprecatedInVersion: '2.0.0',
      sunsetInVersion: '3.0.0',
      replacement: 'IsolatedWorkerSandbox with resource quotas',
    });
  }

  public getSystemVersion(): string {
    return this.systemVersion;
  }

  public setSystemVersion(newVersion: string): void {
    if (!SemVer.isValid(newVersion)) {
      throw new Error(`Cannot set invalid system version: "${newVersion}"`);
    }
    this.systemVersion = newVersion;
    const coreComp = this.components.get('m2_core');
    if (coreComp) {
      this.components.set('m2_core', {
        ...coreComp,
        version: newVersion,
        semver: SemVer.parse(newVersion),
      });
    }
  }

  public getAppVersion(): string {
    return this.appVersion;
  }

  public setAppVersion(newVersion: string): void {
    if (!SemVer.isValid(newVersion)) {
      throw new Error(`Cannot set invalid app version: "${newVersion}"`);
    }
    this.appVersion = newVersion;
  }

  public registerComponent(info: ComponentVersionInfo): void {
    this.components.set(info.componentId, info);
  }

  public getComponent(componentId: string): ComponentVersionInfo | undefined {
    return this.components.get(componentId);
  }

  public getAllComponents(): readonly ComponentVersionInfo[] {
    return Array.from(this.components.values());
  }

  public registerDeprecation(deprecation: DeprecatedFeature): void {
    this.deprecations.push(deprecation);
  }

  public getDeprecations(): readonly DeprecatedFeature[] {
    return [...this.deprecations];
  }

  public checkFeatureDeprecation(featureName: string): DeprecatedFeature | undefined {
    return this.deprecations.find((d) => d.featureName.toLowerCase() === featureName.toLowerCase());
  }
}
