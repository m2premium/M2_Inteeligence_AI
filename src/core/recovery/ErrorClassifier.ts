/**
 * M2 Intelligence AI - Layer 13: Error Classification Engine
 * Differentiates module failures from shared-service failures, preventing
 * cascading false-positive quarantines and establishing clear root-cause linkages.
 */

import type {
  ErrorClassification,
  FailureClassificationType,
  GlobalErrorEvent,
} from '../contracts/error_recovery.js';

export class ErrorClassifier {
  private readonly sharedServiceIdentifiers = new Set([
    'engine_registry',
    'registry',
    'database',
    'sqlite',
    'postgres',
    'storage_pool',
    'connection_pool',
    'router',
    'message_bus',
    'event_dispatcher',
    'rpc_router',
    'shared_renderer',
    'ui_host',
    'network_proxy',
    'http_client_pool',
    'dns_resolver',
  ]);

  /**
   * Classifies an ingested error event according to failure typology and topology.
   */
  public classify(event: GlobalErrorEvent): ErrorClassification {
    const text = `${event.name} ${event.message} ${event.stack ?? ''} ${event.errorType}`.toLowerCase();
    const comp = event.componentId.toLowerCase();
    const sourceEngine = event.sourceEngineId.toLowerCase();

    // 0. Check for Schema Corruption or Critical Configuration failure first
    if (
      text.includes('schema corrupted') ||
      text.includes('schema corruption') ||
      text.includes('invalid migration index') ||
      text.includes('schema tampered') ||
      text.includes('criticalschemacorruption')
    ) {
      return {
        anomalyId: event.id,
        primaryCategory: 'CONFIGURATION_FAILURE',
        isSharedServiceFailure: false,
        failureScope: 'infrastructure_wide',
        suspectedRootCauseId: event.componentId,
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: false,
        explanation: `Critical schema corruption or configuration integrity violation detected on '${event.componentId}'.`,
      };
    }

    // 1. Check for Shared Service / Infrastructure failures
    const isSharedComp = this.isSharedService(comp) || this.isSharedService(sourceEngine);

    if (
      isSharedComp ||
      text.includes('connection pool exhausted') ||
      text.includes('database connection lost') ||
      text.includes('storage quota exceeded') ||
      text.includes('shared renderer crashed') ||
      text.includes('shared message bus fault')
    ) {
      const suspectedRootCauseId = isSharedComp ? event.componentId : this.extractSuspectedSharedService(text, event);
      return {
        anomalyId: event.id,
        primaryCategory: 'SHARED_SERVICE_FAILURE',
        isSharedServiceFailure: true,
        failureScope: 'shared_service',
        suspectedRootCauseId,
        impactedComponentIds: this.extractImpactedComponents(event, suspectedRootCauseId),
        bypassDependentQuarantine: true,
        explanation: `Shared service '${suspectedRootCauseId}' experienced a fault. Dependent consumers are failing due to upstream outage, not internal module defects.`,
      };
    }

    // 2. Registry Failures
    if (
      comp.includes('registry') ||
      text.includes('engine not registered') ||
      text.includes('service locator failed') ||
      text.includes('missing dependency in registry')
    ) {
      return {
        anomalyId: event.id,
        primaryCategory: 'REGISTRY_FAILURE',
        isSharedServiceFailure: true,
        failureScope: 'shared_service',
        suspectedRootCauseId: 'engine_registry',
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: true,
        explanation: `Registry lookup failure for '${event.componentId}'. Downstream modules must not be marked independently corrupt.`,
      };
    }

    // 3. Routing Failures
    if (
      comp.includes('router') ||
      text.includes('unreachable route') ||
      text.includes('message routing failed') ||
      text.includes('dispatch timeout') ||
      text.includes('no handler registered for channel')
    ) {
      return {
        anomalyId: event.id,
        primaryCategory: 'ROUTING_FAILURE',
        isSharedServiceFailure: true,
        failureScope: 'shared_service',
        suspectedRootCauseId: 'message_bus_router',
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: true,
        explanation: `Routing or inter-module message dispatch failed on channel/route.`,
      };
    }

    // 4. Build / Package Failures
    if (
      sourceEngine === 'build_package' ||
      text.includes('compilation error') ||
      text.includes('bundler failed') ||
      text.includes('esbuild') ||
      text.includes('typescript compiler') ||
      text.includes('syntax error') ||
      text.includes('unexpected token') ||
      text.includes('failed to bundle')
    ) {
      return {
        anomalyId: event.id,
        primaryCategory: 'BUILD_FAILURE',
        isSharedServiceFailure: false,
        failureScope: 'local_component',
        suspectedRootCauseId: event.componentId,
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: false,
        explanation: `Source compilation or asset bundling failed for component '${event.componentId}'.`,
      };
    }

    // 5. Deployment / Installation Failures
    if (
      sourceEngine === 'deployment_engine' ||
      text.includes('device connection lost') ||
      text.includes('adb install error') ||
      text.includes('handshake authorization failed') ||
      text.includes('package install rejected') ||
      text.includes('device staging timeout')
    ) {
      return {
        anomalyId: event.id,
        primaryCategory: 'DEPLOYMENT_FAILURE',
        isSharedServiceFailure: false,
        failureScope: 'local_component',
        suspectedRootCauseId: event.componentId,
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: false,
        explanation: `Binary staging, device transport, or packaging install failed for '${event.componentId}'.`,
      };
    }

    // 6. Dependency Failures
    if (
      text.includes('module not found') ||
      text.includes('cannot find module') ||
      text.includes('unresolved import') ||
      text.includes('missing peer dependency') ||
      text.includes('package version conflict')
    ) {
      return {
        anomalyId: event.id,
        primaryCategory: 'DEPENDENCY_FAILURE',
        isSharedServiceFailure: false,
        failureScope: 'local_component',
        suspectedRootCauseId: event.componentId,
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: false,
        explanation: `Missing or incompatible external package dependency identified for '${event.componentId}'.`,
      };
    }

    // 7. Configuration Failures
    if (
      text.includes('missing environment variable') ||
      text.includes('invalid configuration') ||
      text.includes('malformed config') ||
      text.includes('unrecognized parameter') ||
      text.includes('schema validation failed')
    ) {
      return {
        anomalyId: event.id,
        primaryCategory: 'CONFIGURATION_FAILURE',
        isSharedServiceFailure: false,
        failureScope: 'local_component',
        suspectedRootCauseId: event.componentId,
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: false,
        explanation: `Configuration setting or required environment parameter missing/invalid for '${event.componentId}'.`,
      };
    }

    // 8. Isolated Module Failure
    if (event.severity === 'ERROR' || event.severity === 'CRITICAL' || event.severity === 'WARNING') {
      return {
        anomalyId: event.id,
        primaryCategory: 'MODULE_FAILURE',
        isSharedServiceFailure: false,
        failureScope: 'local_component',
        suspectedRootCauseId: event.componentId,
        impactedComponentIds: [event.componentId],
        bypassDependentQuarantine: false,
        explanation: `Isolated runtime failure contained within module '${event.componentId}'.`,
      };
    }

    return {
      anomalyId: event.id,
      primaryCategory: 'UNKNOWN_FAILURE',
      isSharedServiceFailure: false,
      failureScope: 'local_component',
      suspectedRootCauseId: event.componentId,
      impactedComponentIds: [event.componentId],
      bypassDependentQuarantine: false,
      explanation: `Unclassified anomaly encountered in '${event.componentId}'.`,
    };
  }

  public isSharedService(identifier: string): boolean {
    const id = identifier.toLowerCase();
    for (const shared of this.sharedServiceIdentifiers) {
      if (id.includes(shared)) return true;
    }
    return false;
  }

  private extractSuspectedSharedService(text: string, event: GlobalErrorEvent): string {
    if (text.includes('database') || text.includes('sqlite') || text.includes('postgres')) {
      return 'shared_database_service';
    }
    if (text.includes('renderer')) {
      return 'shared_renderer_service';
    }
    if (text.includes('router') || text.includes('bus')) {
      return 'shared_message_bus';
    }
    return event.componentId;
  }

  private extractImpactedComponents(event: GlobalErrorEvent, rootCauseId: string): string[] {
    const impacted = new Set<string>();
    if (event.componentId !== rootCauseId) {
      impacted.add(event.componentId);
    }
    if (event.context.affectedModules && Array.isArray(event.context.affectedModules)) {
      for (const m of event.context.affectedModules) {
        if (typeof m === 'string') impacted.add(m);
      }
    }
    if (impacted.size === 0) {
      impacted.add(event.componentId);
    }
    return Array.from(impacted);
  }
}
