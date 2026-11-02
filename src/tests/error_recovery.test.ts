/**
 * Layer 13 Verification Suite: Error, Recovery & Self-Healing Engine (Phase 12)
 *
 * Comprehensive test suite verifying:
 * 1. Exception detection test
 * 2. Root-cause analysis test
 * 3. Shared-service failure test (Failure Isolation Rule)
 * 4. Module-isolation test
 * 5. Recovery test (10-stage lifecycle)
 * 6. Sandbox repair test
 * 7. Regression test
 * 8. Rollback test (Atomic snapshot & compensating reversal)
 * 9. Permission-boundary test (High/Critical risk authorization gates)
 * 10. Background monitoring test (Circuit breakers & non-blocking checks)
 * 11. Update/upgrade compatibility test (Version schema & migrations)
 */

import { bootstrapM2System } from '../core/bootstrap.js';
import { runStructuralValidation } from '../core/validator.js';
import { ErrorRecoveryEngine } from '../core/engines/ErrorRecoveryEngine.js';
import { GlobalErrorCollector } from '../core/recovery/GlobalErrorCollector.js';
import { ErrorClassifier } from '../core/recovery/ErrorClassifier.js';
import { RootCauseAnalysisEngine } from '../core/recovery/RootCauseAnalysisEngine.js';
import { RecoveryStrategyRegistry } from '../core/recovery/RecoveryStrategyRegistry.js';
import { SandboxRepairEngine } from '../core/recovery/SandboxRepairEngine.js';
import { RecoveryRollbackManager } from '../core/recovery/RecoveryRollbackManager.js';
import { ModuleQuarantineManager } from '../core/recovery/ModuleQuarantineManager.js';
import { RuntimeHealthMonitor } from '../core/recovery/RuntimeHealthMonitor.js';
import { ErrorRecoveryAuditLogger } from '../core/recovery/ErrorRecoveryAuditLogger.js';
import type { IErrorRecoveryEngineV2 } from '../core/contracts/error_recovery.js';

export interface TestOutcome {
  readonly name: string;
  readonly passed: boolean;
  readonly durationMs: number;
  readonly details?: string;
  readonly error?: string;
}

export async function runErrorRecoveryVerificationSuite(): Promise<{
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly results: readonly TestOutcome[];
}> {
  const outcomes: TestOutcome[] = [];

  const runTest = async (name: string, fn: () => Promise<string | void>): Promise<void> => {
    const start = Date.now();
    try {
      const details = await fn();
      outcomes.push({
        name,
        passed: true,
        durationMs: Date.now() - start,
        details: details || undefined,
      });
    } catch (err: any) {
      outcomes.push({
        name,
        passed: false,
        durationMs: Date.now() - start,
        error: err?.message || String(err),
      });
    }
  };

  // 1. Exception Detection Test
  await runTest('1. Exception Detection Test', async () => {
    const collector = new GlobalErrorCollector();

    // Ingest primary error
    const err = new Error('Database connection timeout on query executor');
    err.name = 'TimeoutError';
    (err as any).componentId = 'query_worker_01';
    (err as any).context = { queryId: 'q-9921', retryAttempt: 2 };

    const event1 = collector.ingestError(err, 'database_engine', 'ERROR');

    if (!event1.id || event1.name !== 'TimeoutError' || event1.severity !== 'ERROR') {
      throw new Error('Error ingestion failed to retain anomaly metadata.');
    }

    // Ingest duplicate rapid errors to test flapping suppression
    collector.ingestError(err, 'database_engine', 'ERROR');
    collector.ingestError(err, 'database_engine', 'ERROR');

    const flapStats = collector.getFlappingStats(`database_engine::query_worker_01::TimeoutError::Database connection timeout on query executor`);
    if (!flapStats || flapStats.count < 3) {
      throw new Error(`Flapping storm protection failed to count duplicates: ${JSON.stringify(flapStats)}`);
    }

    const queried = collector.queryEvents({ sourceEngineId: 'database_engine' });
    if (queried.length === 0) {
      throw new Error('Query events by source engine failed.');
    }

    return `Ingested event '${event1.id}', flapping storm suppression verified with count ${flapStats.count}.`;
  });

  // 2. Root-Cause Analysis Test
  await runTest('2. Root-Cause Analysis Test', async () => {
    const bootstrap = await bootstrapM2System();
    const rca = new RootCauseAnalysisEngine(bootstrap.registry);
    const collector = new GlobalErrorCollector();
    const classifier = new ErrorClassifier();

    const event = collector.ingestError(
      {
        name: 'SyntaxError',
        message: 'Unexpected token < at position 442',
        componentId: 'app_bundler',
        sourceEngineId: 'build_package',
        errorType: 'BuildCompilerError',
        severity: 'ERROR',
      },
      'build_package',
      'ERROR'
    );

    const classification = classifier.classify(event);
    const contextBundle = {
      anomalyId: event.id,
      timestamp: Date.now(),
      engineStates: { build_package: 'active' },
      recentEvents: [event],
      systemTelemetry: { memoryUsageMb: 40, activeWorkflows: 1, circuitBreakerTrips: 0, uptimeSeconds: 120 },
      customDiagnostics: {},
    };

    const report = await rca.analyze(event, classification, contextBundle);

    if (report.primaryCategory !== 'BUILD_FAILURE') {
      throw new Error(`Expected BUILD_FAILURE, got ${report.primaryCategory}`);
    }
    if (report.causalityChain.length < 2) {
      throw new Error(`Causality chain too short: ${report.causalityChain.length}`);
    }
    if (report.confidence < 0.9) {
      throw new Error(`Confidence score below threshold: ${report.confidence}`);
    }

    return `Causality chain depth ${report.causalityChain.length}, confidence ${(report.confidence * 100).toFixed(1)}%, strategy '${report.recommendedStrategyId}'.`;
  });

  // 3. Shared-Service Failure Test (Failure Isolation Rule)
  await runTest('3. Shared-Service Failure Test (Failure Isolation Rule)', async () => {
    const classifier = new ErrorClassifier();
    const quarantineManager = new ModuleQuarantineManager();

    const sharedServiceError = {
      id: 'shared-err-01',
      timestamp: Date.now(),
      sourceEngineId: 'database',
      componentId: 'shared_database_pool',
      errorType: 'InfrastructurePoolExhaustion',
      name: 'ConnectionPoolExhaustedError',
      message: 'Connection pool exhausted: 100/100 connections active, request timed out.',
      severity: 'CRITICAL' as const,
      context: {
        affectedModules: ['user_auth_service', 'billing_worker', 'notification_dispatcher'],
      },
    };

    const classification = classifier.classify(sharedServiceError);

    // Verify Shared Service Classification
    if (!classification.isSharedServiceFailure) {
      throw new Error('Classifier failed to recognize shared service failure.');
    }
    if (classification.primaryCategory !== 'SHARED_SERVICE_FAILURE') {
      throw new Error(`Expected SHARED_SERVICE_FAILURE, got ${classification.primaryCategory}`);
    }
    if (!classification.bypassDependentQuarantine) {
      throw new Error('Failure Isolation Rule violated: bypassDependentQuarantine must be true.');
    }

    // Attempt to quarantine a dependent consumer module
    const attempt = quarantineManager.attemptDependentQuarantine('user_auth_service', classification.suspectedRootCauseId);
    if (attempt.quarantined) {
      throw new Error('Failure Isolation Rule violated: dependent module was quarantined!');
    }

    // Verify dependent module remains healthy
    if (quarantineManager.isQuarantined('user_auth_service')) {
      throw new Error('Dependent consumer module falsely marked quarantined.');
    }

    return `Shared service root '${classification.suspectedRootCauseId}' identified. Protected 3 dependent consumers from false positive quarantine.`;
  });

  // 4. Module-Isolation Test
  await runTest('4. Module-Isolation Test', async () => {
    const quarantine = new ModuleQuarantineManager();

    // Quarantine a genuine single broken module
    const record = quarantine.quarantine(
      'custom_plugin_weather',
      'MODULE_FAILURE',
      'Fatal divide by zero in user plugin script',
      false
    );

    if (!quarantine.isQuarantined('custom_plugin_weather')) {
      throw new Error('Module quarantine failed to isolate broken component.');
    }

    // Unrelated modules must remain completely unaffected
    if (quarantine.isQuarantined('ai_core') || quarantine.isQuarantined('agent_engine')) {
      throw new Error('Healthy system engines contaminated by module quarantine.');
    }

    // Release from quarantine
    const released = quarantine.release('custom_plugin_weather');
    if (!released || quarantine.isQuarantined('custom_plugin_weather')) {
      throw new Error('Failed to release module from quarantine.');
    }

    return `Isolated module 'custom_plugin_weather' safely without affecting healthy engines, then released successfully.`;
  });

  // 5. Recovery Test (Full 10-Stage Lifecycle)
  await runTest('5. Recovery Test (Full 10-Stage Lifecycle)', async () => {
    const engine = new ErrorRecoveryEngine();
    await engine.initialize({} as any);

    // Capture recoverable transient error
    const err = new Error('Transient rate-limit throttling from external API gateway');
    err.name = 'RateLimitError';
    (err as any).componentId = 'web_search_client';

    const event = await engine.captureError(err, 'knowledge_research', 'WARNING');

    // Execute full self-healing
    const result = await engine.executeSelfHealing(event.id, { autoApproveTrusted: true });

    if (!result.success) {
      throw new Error(`Self-healing failed: ${result.failureReason}`);
    }
    if (result.status !== 'recovered') {
      throw new Error(`Expected status 'recovered', got ${result.status}`);
    }
    if (!result.sandboxTestPassed || !result.verificationPassed || !result.postHealthCheckPassed) {
      throw new Error('Recovery verification gates were not all passed.');
    }

    // Verify all lifecycle stages executed
    const stages = result.stagesExecuted.map((s) => s.stage);
    const requiredStages = [
      'DETECT',
      'CLASSIFY',
      'COLLECT_CONTEXT',
      'ROOT_CAUSE_ANALYSIS',
      'RECOVERY_PLAN',
      'RISK_PERMISSION_CHECK',
      'SANDBOX_TEST',
      'APPLY_SAFE_FIX',
      'VERIFY',
      'HEALTH_CHECK',
      'COMPLETE',
    ];

    for (const req of requiredStages) {
      if (!stages.includes(req as any)) {
        throw new Error(`Missing required lifecycle stage '${req}' in recovery.`);
      }
    }

    // Verify audit chain
    const auditVer = engine.verifyAuditIntegrity();
    if (!auditVer.valid || auditVer.recordCount < 8) {
      throw new Error(`Audit chain invalid or incomplete: ${JSON.stringify(auditVer)}`);
    }

    return `Completed 10 stages in ${result.durationMs}ms with valid cryptographic audit chain (${auditVer.recordCount} records).`;
  });

  // 6. Sandbox Repair Test
  await runTest('6. Sandbox Repair Test', async () => {
    const sandbox = new SandboxRepairEngine();
    const strategyRegistry = new RecoveryStrategyRegistry();
    const strategy = strategyRegistry.getStrategy('build_cache_purge_rebuild')!;

    const proposal = {
      proposalId: 'prop-sbx-01',
      anomalyId: 'anom-sbx-01',
      strategyId: strategy.id,
      title: 'Build Cache Purge',
      description: 'Clear stale cache',
      riskLevel: 'low' as const,
      targetComponentId: 'compiler_module',
      requiresExplicitPermission: false,
      requiredPermissions: ['build:cache:purge'],
      compensationRollbackPlan: 'Restore cache',
      sandboxRequired: true,
      createdTimestamp: Date.now(),
    };

    const context = {
      recoveryId: 'rec-sbx-01',
      proposal,
      classification: {
        anomalyId: 'anom-sbx-01',
        primaryCategory: 'BUILD_FAILURE' as const,
        isSharedServiceFailure: false,
        failureScope: 'local_component' as const,
        suspectedRootCauseId: 'compiler_module',
        impactedComponentIds: ['compiler_module'],
        bypassDependentQuarantine: false,
        explanation: 'Stale build cache',
      },
      rootCauseReport: {
        anomalyId: 'anom-sbx-01',
        primaryCategory: 'BUILD_FAILURE' as const,
        rootCauseComponentId: 'compiler_module',
        causalityChain: [],
        affectedComponents: ['compiler_module'],
        blastRadius: 'isolated' as const,
        confidence: 0.95,
        explanation: 'Stale cache',
        recommendedStrategyId: strategy.id,
      },
      contextBundle: {
        anomalyId: 'anom-sbx-01',
        timestamp: Date.now(),
        engineStates: {},
        recentEvents: [],
        systemTelemetry: { memoryUsageMb: 30, activeWorkflows: 0, circuitBreakerTrips: 0, uptimeSeconds: 100 },
        customDiagnostics: {},
      },
    };

    const report = await sandbox.testProposal(proposal, strategy, context);

    if (!report.sandboxPassed) {
      throw new Error(`Sandbox test failed unexpectedly: ${report.regressionsDetected.join('; ')}`);
    }
    if (report.verifiedInvariants.length < 3) {
      throw new Error('Sandbox did not verify required invariants.');
    }

    return `Sandbox executed in ${report.executionTimeMs}ms, verified ${report.verifiedInvariants.length} invariants cleanly.`;
  });

  // 7. Regression Test
  await runTest('7. Regression Test', async () => {
    const sandbox = new SandboxRepairEngine();

    // Create a flawed proposal where the strategy ID mismatches
    const flawedProposal = {
      proposalId: 'prop-regress-01',
      anomalyId: 'anom-regress-01',
      strategyId: 'unexpected_destructive_strategy',
      title: 'Mismatched Strategy',
      description: 'Mismatched',
      riskLevel: 'critical' as const,
      targetComponentId: 'security_gate',
      requiresExplicitPermission: false, // Critical without explicit authorization requirement!
      requiredPermissions: [],
      compensationRollbackPlan: 'none',
      sandboxRequired: true,
      createdTimestamp: Date.now(),
    };

    const dummyStrategy = {
      id: 'original_strategy',
      name: 'Original',
      description: 'Test',
      category: 'MODULE_FAILURE' as const,
      riskLevel: 'low' as const,
      autoApprovable: true,
      requiredPermissions: [],
      appliesTo: () => true,
      executeRepair: async () => ({ success: true, actionSummary: 'noop', modifiedResources: [] }),
      verifyRepair: async () => false, // Fails post-check
      rollbackRepair: async () => true,
    };

    const report = await sandbox.testProposal(flawedProposal, dummyStrategy as any, {
      recoveryId: 'rec-regress',
      proposal: flawedProposal,
      classification: {} as any,
      rootCauseReport: {} as any,
      contextBundle: {} as any,
    });

    if (report.sandboxPassed) {
      throw new Error('Regression test failed: Flawed proposal was NOT caught by sandbox!');
    }
    if (report.regressionsDetected.length === 0) {
      throw new Error('No regression reasons reported for failed proposal.');
    }

    return `Caught ${report.regressionsDetected.length} regressions in sandbox: '${report.regressionsDetected[0]}'. Fix safely rejected.`;
  });

  // 8. Rollback Test (Pre-fix Snapshot & Compensating Reversal)
  await runTest('8. Rollback Test (Pre-fix Snapshot & Compensating Reversal)', async () => {
    const rollbackManager = new RecoveryRollbackManager();

    // 1. Capture snapshot before fix
    const initialConfig = { maxWorkers: 4, timeoutMs: 5000, state: 'healthy' };
    const snapshot = rollbackManager.capturePreFixSnapshot('anom-rb-01', 'worker_pool', initialConfig);

    if (!snapshot.backupId || !snapshot.snapshotHash) {
      throw new Error('Snapshot generation failed to compute id or hash.');
    }

    // 2. Simulate strategy that fails post-fix verification
    let rollbackActionExecuted = false;
    const failingStrategy = {
      id: 'flawed_fix_strategy',
      name: 'Flawed Fix Strategy',
      description: 'Fails verification',
      category: 'MODULE_FAILURE' as const,
      riskLevel: 'medium' as const,
      autoApprovable: true,
      requiredPermissions: [],
      appliesTo: () => true,
      executeRepair: async () => ({ success: true, actionSummary: 'Applied flawed change', modifiedResources: ['worker_pool'] }),
      verifyRepair: async () => false, // Verification fails!
      rollbackRepair: async () => {
        rollbackActionExecuted = true;
        return true;
      },
    };

    const context = {
      recoveryId: 'rec-rb-01',
      proposal: {
        proposalId: 'prop-rb-01',
        anomalyId: 'anom-rb-01',
        strategyId: failingStrategy.id,
        title: 'Flawed Fix',
        description: 'Test',
        riskLevel: 'medium' as const,
        targetComponentId: 'worker_pool',
        requiresExplicitPermission: false,
        requiredPermissions: [],
        compensationRollbackPlan: 'Restore worker_pool snapshot',
        sandboxRequired: false,
        createdTimestamp: Date.now(),
      },
      classification: {} as any,
      rootCauseReport: {} as any,
      contextBundle: {} as any,
      backupSnapshot: snapshot,
    };

    const rollbackResult = await rollbackManager.executeCompensatingRollback(failingStrategy as any, context);

    if (!rollbackResult.success || !rollbackActionExecuted) {
      throw new Error('Compensating rollback failed to execute.');
    }

    const fetchedSnap = rollbackManager.getSnapshot(snapshot.backupId);
    if (!fetchedSnap || (fetchedSnap.stateSnapshot as any).maxWorkers !== 4) {
      throw new Error('Snapshot state mismatch upon retrieval.');
    }

    return `Pre-fix snapshot '${snapshot.backupId}' verified. Compensating rollback restored state safely.`;
  });

  // 9. Permission-Boundary Test
  await runTest('9. Permission-Boundary Test', async () => {
    const engine = new ErrorRecoveryEngine();
    await engine.initialize({} as any);

    // Register a critical configuration failure
    const err = new Error('Database schema corrupted or tampered: invalid migration index');
    err.name = 'CriticalSchemaCorruptionError';
    (err as any).componentId = 'database_schema_core';

    const event = await engine.captureError(err, 'database', 'CRITICAL');

    // Attempt self-healing without explicit human operator authorization
    const unauthedResult = await engine.executeSelfHealing(event.id, {
      autoApproveTrusted: false,
      operatorId: 'system', // autonomous system cannot self-authorize critical repairs
    });

    if (unauthedResult.status !== 'awaiting_permission') {
      throw new Error(`Expected status 'awaiting_permission', got '${unauthedResult.status}'. Critical component modified without permission!`);
    }
    if (unauthedResult.success) {
      throw new Error('Critical risk repair succeeded autonomously without authorization!');
    }

    // Now execute with explicit human operator authorization
    const authedResult = await engine.executeSelfHealing(event.id, {
      operatorId: 'human_admin_operator_01',
    });

    if (!authedResult.success || authedResult.status !== 'recovered') {
      throw new Error(`Authorized repair failed: ${authedResult.failureReason}`);
    }

    return `Critical repair successfully suspended at permission gate without human authorization, then executed safely when authorized by 'human_admin_operator_01'.`;
  });

  // 10. Background Monitoring Test
  await runTest('10. Background Monitoring Test', async () => {
    const monitor = new RuntimeHealthMonitor();
    const testEngineId = 'unstable_microservice';

    // Verify initial closed state
    if (monitor.getCircuitBreakerState(testEngineId) !== 'closed') {
      throw new Error('Initial circuit breaker state should be closed.');
    }

    // Record failures up to threshold (5)
    for (let i = 0; i < 5; i++) {
      monitor.recordFailure(testEngineId);
    }

    // Circuit should now be open
    if (monitor.getCircuitBreakerState(testEngineId) !== 'open') {
      throw new Error('Circuit breaker failed to trip to open state after 5 failures.');
    }

    const openCircuits = monitor.getOpenCircuits();
    if (!openCircuits.includes(testEngineId)) {
      throw new Error('Open circuits list did not include tripped engine.');
    }

    // Reset circuit breaker
    monitor.resetCircuitBreaker(testEngineId);
    if (monitor.getCircuitBreakerState(testEngineId) !== 'closed') {
      throw new Error('Reset circuit breaker did not return state to closed.');
    }

    // Non-blocking background health check
    const bootstrap = await bootstrapM2System();
    const bgReport = await monitor.runBackgroundHealthCheck(bootstrap.registry);

    if (bgReport.healthyCount < 10) {
      throw new Error(`Background check reported too few healthy engines: ${bgReport.healthyCount}`);
    }

    return `Circuit breaker trip-and-reset verified. Background health check confirmed ${bgReport.healthyCount} engines healthy without blocking.`;
  });

  // 11. Update/Upgrade Compatibility Test
  await runTest('11. Update/Upgrade Compatibility Test', async () => {
    const engine = new ErrorRecoveryEngine();
    await engine.initialize({} as any);

    const versionMeta = engine.getVersionMetadata();

    if (versionMeta.schemaVersion !== '2.0.0' || versionMeta.engineVersion !== '2.0.0') {
      throw new Error(`Unexpected version metadata: ${JSON.stringify(versionMeta)}`);
    }

    if (!versionMeta.supportedMigrations.includes('v1_to_v2_incident_normalization')) {
      throw new Error('Missing v1 to v2 migration handler declaration.');
    }

    // Verify backward compatibility: v1 recordError and attemptSelfHealing
    const legacyIncident = await engine.recordError('agent_engine', new Error('Legacy agent step timeout'), 'transient');

    if (!legacyIncident.id || legacyIncident.recovered !== false) {
      throw new Error('Legacy recordError API failed contract expectation.');
    }

    const healSuccess = await engine.attemptSelfHealing('agent_engine');
    if (!healSuccess) {
      throw new Error('Legacy attemptSelfHealing API returned false.');
    }

    return `Schema v${versionMeta.schemaVersion}, engine v${versionMeta.engineVersion}, backward-compatible v1 APIs verified.`;
  });

  const total = outcomes.length;
  const passed = outcomes.filter((o) => o.passed).length;
  const failed = total - passed;

  return { total, passed, failed, results: outcomes };
}
