/**
 * M2 Intelligence AI - Layer 06: Universal Tool Registry
 * Manages tool registration, discovery, compatibility verification, and metadata schemas.
 */

import type {
  IToolAdapter,
  IUniversalToolRegistry,
  OnlineRequirement,
  SupportedPlatform,
  ToolCategory,
  ToolMetadata,
  ToolRiskLevel,
} from '../contracts/tools.js';

export class UniversalToolRegistry implements IUniversalToolRegistry {
  private readonly adapters: Map<string, IToolAdapter> = new Map();
  private readonly nameIndex: Map<string, string> = new Map(); // name -> id

  public registerAdapter(adapter: IToolAdapter): void {
    const meta = adapter.metadata;
    if (!meta.id || !meta.name) {
      throw new Error('Invalid tool adapter: missing required id or name.');
    }

    // Validate parameters schema
    for (const param of meta.parameters) {
      if (!param.name || !param.type) {
        throw new Error(`Tool '${meta.id}' has invalid parameter schema without name or type.`);
      }
    }

    this.adapters.set(meta.id, adapter);
    this.nameIndex.set(meta.name.toLowerCase(), meta.id);
  }

  public unregisterAdapter(toolId: string): boolean {
    const adapter = this.adapters.get(toolId);
    if (!adapter) return false;

    this.adapters.delete(toolId);
    this.nameIndex.delete(adapter.metadata.name.toLowerCase());
    return true;
  }

  public getAdapter(toolIdOrName: string): IToolAdapter | undefined {
    if (this.adapters.has(toolIdOrName)) {
      return this.adapters.get(toolIdOrName);
    }
    const resolvedId = this.nameIndex.get(toolIdOrName.toLowerCase());
    if (resolvedId && this.adapters.has(resolvedId)) {
      return this.adapters.get(resolvedId);
    }
    return undefined;
  }

  public listAdapters(): readonly IToolAdapter[] {
    return Array.from(this.adapters.values());
  }

  public discover(filter?: {
    category?: ToolCategory;
    capability?: string;
    riskLevel?: ToolRiskLevel;
    platform?: SupportedPlatform;
    onlineRequirement?: OnlineRequirement;
  }): readonly IToolAdapter[] {
    let result = Array.from(this.adapters.values());

    if (!filter) return result;

    if (filter.category) {
      result = result.filter((a) => a.metadata.category === filter.category);
    }

    if (filter.capability) {
      const capQuery = filter.capability.toLowerCase();
      result = result.filter((a) =>
        a.metadata.capabilities.some((c) => c.toLowerCase().includes(capQuery))
      );
    }

    if (filter.riskLevel) {
      result = result.filter((a) => a.metadata.riskLevel === filter.riskLevel);
    }

    if (filter.platform) {
      result = result.filter(
        (a) =>
          a.metadata.supportedPlatforms.includes('all') ||
          a.metadata.supportedPlatforms.includes(filter.platform!)
      );
    }

    if (filter.onlineRequirement) {
      result = result.filter((a) => a.metadata.onlineRequirement === filter.onlineRequirement);
    }

    return result;
  }

  public getToolsMetadata(): readonly ToolMetadata[] {
    return Array.from(this.adapters.values()).map((a) => a.metadata);
  }

  public checkCompatibility(
    toolId: string,
    currentPlatform: SupportedPlatform = 'browser'
  ): { compatible: boolean; issues: readonly string[] } {
    const adapter = this.getAdapter(toolId);
    if (!adapter) {
      return { compatible: false, issues: [`Tool '${toolId}' is not registered.`] };
    }

    const issues: string[] = [];
    const meta = adapter.metadata;

    if (meta.deprecated) {
      issues.push(`Tool '${meta.id}' is deprecated: ${meta.deprecationReason || 'No reason specified'}`);
    }

    const supportsPlatform =
      meta.supportedPlatforms.includes('all') || meta.supportedPlatforms.includes(currentPlatform);

    if (!supportsPlatform) {
      issues.push(
        `Tool '${meta.id}' supports [${meta.supportedPlatforms.join(', ')}] but current platform is '${currentPlatform}'.`
      );
    }

    return {
      compatible: issues.length === 0 || (issues.length === 1 && !!meta.deprecated),
      issues,
    };
  }
}
