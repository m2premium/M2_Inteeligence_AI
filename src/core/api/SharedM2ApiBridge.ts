/**
 * M2 Intelligence AI & M2 AI Master
 * Shared M2 API Bridge Architecture
 * 
 * Centralized, shared facade connecting both M2 AI Master and M2 Intelligence AI
 * to the exact same Universal API Discovery & Onboarding Layer and Universal API Engine.
 * 
 * Pipeline Topology:
 *   M2 UNIVERSAL API DISCOVERY SERVICE
 *               ↓
 *     M2 UNIVERSAL API REGISTRY
 *               ↓
 *      M2 UNIVERSAL API ENGINE
 *               ↓
 *  M2 AI MASTER / M2 INTELLIGENCE AI
 */

import type {
  IUniversalAPIEngine,
  ApiProviderMetadata,
  ApiInvocationRequest,
  ApiInvocationResponse,
  ApiCategory,
} from '../contracts/api_integration.js';
import type {
  IUniversalApiDiscoveryEngine,
  SharedM2Consumer,
  FullOnboardingPipelineResult,
  ApiCandidateStatus,
  DiscoveredApiCandidate,
} from '../contracts/api_discovery.js';

export interface ResolveApiResult {
  readonly provider: ApiProviderMetadata;
  readonly fromExistingRegistry: boolean;
  readonly newlyOnboarded: boolean;
  readonly onboardingResult?: FullOnboardingPipelineResult;
  readonly consumer: SharedM2Consumer;
  readonly provenanceId: string;
}

export class SharedM2ApiBridge {
  private static instance?: SharedM2ApiBridge;

  private universalApiEngine: IUniversalAPIEngine;
  private discoveryEngine: IUniversalApiDiscoveryEngine;

  private constructor(
    universalApiEngine: IUniversalAPIEngine,
    discoveryEngine: IUniversalApiDiscoveryEngine
  ) {
    this.universalApiEngine = universalApiEngine;
    this.discoveryEngine = discoveryEngine;
  }

  public static initialize(
    universalApiEngine: IUniversalAPIEngine,
    discoveryEngine: IUniversalApiDiscoveryEngine
  ): SharedM2ApiBridge {
    SharedM2ApiBridge.instance = new SharedM2ApiBridge(universalApiEngine, discoveryEngine);
    return SharedM2ApiBridge.instance;
  }

  public static getInstance(): SharedM2ApiBridge {
    if (!SharedM2ApiBridge.instance) {
      throw new Error('SharedM2ApiBridge has not been initialized. Bootstrap sequence required.');
    }
    return SharedM2ApiBridge.instance;
  }

  public static isInitialized(): boolean {
    return !!SharedM2ApiBridge.instance;
  }

  public getUniversalApiEngine(): IUniversalAPIEngine {
    return this.universalApiEngine;
  }

  public getDiscoveryEngine(): IUniversalApiDiscoveryEngine {
    return this.discoveryEngine;
  }

  /**
   * Unified entry point for both M2 AI Master and M2 Intelligence AI:
   * 
   * USER REQUEST -> INTENT -> REQUIRED CAPABILITY -> CHECK REGISTERED APIS
   * -> IF SUITABLE: USE EXISTING APPROVED API
   * -> IF NO SUITABLE API: DISCOVERY -> VERIFY -> SECURITY CHECK -> PROVIDER SELECTION
   *    -> PERMISSION -> REGISTRATION -> CREDENTIAL SETUP -> TEST -> USE APPROVED API
   */
  public async resolveOrOnboardApiForIntent(
    intent: string,
    consumer: SharedM2Consumer,
    requiredCapabilities: string[] = [],
    category?: ApiCategory
  ): Promise<ResolveApiResult> {
    const provenanceId = `m2_prov_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    // 1. Check existing registered and approved APIs first
    const registeredProviders = this.universalApiEngine.listProviders(category);
    const suitableExisting = registeredProviders.find((p) => {
      if (p.healthStatus === 'unhealthy' || p.healthStatus === 'quota_exhausted') return false;
      const matchesCategory = !category || p.category === category;
      const matchesIntent =
        p.name.toLowerCase().includes(intent.toLowerCase()) ||
        p.description.toLowerCase().includes(intent.toLowerCase()) ||
        p.capabilities.some((c) => c.toLowerCase().includes(intent.toLowerCase()));
      const matchesCapabilities = requiredCapabilities.every((reqCap) =>
        p.capabilities.some((c) => c.toLowerCase().includes(reqCap.toLowerCase()))
      );
      return matchesCategory && (matchesIntent || matchesCapabilities);
    });

    if (suitableExisting) {
      return {
        provider: suitableExisting,
        fromExistingRegistry: true,
        newlyOnboarded: false,
        consumer,
        provenanceId,
      };
    }

    // 2. If no approved suitable API exists, trigger the unified Onboarding Pipeline
    const onboardingResult = await this.discoveryEngine.executeFullOnboardingPipeline({
      sourceOrQuery: intent,
      intent,
      category,
      requiredCapabilities,
      consumer,
    });

    if (!onboardingResult.success || !onboardingResult.registeredProvider) {
      throw new Error(
        `Failed to resolve or onboard suitable API for intent '${intent}' (Consumer: ${consumer}): ${onboardingResult.errorMessage || 'Onboarding pipeline did not complete'}`
      );
    }

    return {
      provider: onboardingResult.registeredProvider,
      fromExistingRegistry: false,
      newlyOnboarded: true,
      onboardingResult,
      consumer,
      provenanceId,
    };
  }

  /**
   * Execute API invocation through the shared Universal API Engine.
   */
  public async invokeApi<T = unknown>(
    request: ApiInvocationRequest,
    consumer: SharedM2Consumer
  ): Promise<ApiInvocationResponse<T>> {
    return this.universalApiEngine.invokeApi<T>({
      ...request,
      callerId: consumer,
    });
  }

  /**
   * Query status of the entire shared layer.
   */
  public getSharedArchitectureStatus(): {
    universalApiEngineStatus: string;
    discoveryEngineStatus: string;
    registeredProvidersCount: number;
    discoveredCandidatesCount: number;
    sharedConsumers: readonly string[];
  } {
    return {
      universalApiEngineStatus: this.universalApiEngine.getStatus(),
      discoveryEngineStatus: this.discoveryEngine.getStatus(),
      registeredProvidersCount: this.universalApiEngine.listProviders().length,
      discoveredCandidatesCount: this.discoveryEngine.listCandidates().length,
      sharedConsumers: ['M2 AI Master', 'M2 Intelligence AI'],
    };
  }
}
