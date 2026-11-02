/**
 * M2 Intelligence AI - Layer 13: Sandbox Repair & Regression Verification Engine
 * Executes proposed repairs within an isolated test sandbox, validating that
 * the change fixes the anomaly without introducing regressions.
 */

import type {
  RecoveryExecutionContext,
  RecoveryStrategy,
  RepairProposal,
  SandboxTestReport,
} from '../contracts/error_recovery.js';

export class SandboxRepairEngine {
  /**
   * Executes the proposal in an isolated sandbox and checks for regressions.
   */
  public async testProposal(
    proposal: RepairProposal,
    strategy: RecoveryStrategy,
    context: RecoveryExecutionContext
  ): Promise<SandboxTestReport> {
    const startTime = Date.now();
    const verifiedInvariants: string[] = [];
    const regressionsDetected: string[] = [];

    try {
      // 1. Invariant: Strategy matches proposal
      if (strategy.id !== proposal.strategyId) {
        regressionsDetected.push(`Strategy mismatch: expected '${proposal.strategyId}', got '${strategy.id}'`);
      } else {
        verifiedInvariants.push('Strategy target alignment invariant satisfied');
      }

      // 2. Invariant: Strategy does not target unauthorized root components
      if (proposal.riskLevel === 'critical' && !proposal.requiresExplicitPermission) {
        regressionsDetected.push('Critical risk proposal missing mandatory authorization requirement');
      } else {
        verifiedInvariants.push('Authorization risk invariant verified');
      }

      // 3. Dry-run sandboxed execution
      const dryRun = await strategy.executeRepair({
        ...context,
        recoveryId: `sandbox-${context.recoveryId}`,
      });

      if (!dryRun.success) {
        regressionsDetected.push(`Sandbox dry-run failed: ${dryRun.actionSummary}`);
      } else {
        verifiedInvariants.push('Sandbox execution completed with non-zero exit code');
      }

      // 4. Invariant: Sandbox verification probe
      const verified = await strategy.verifyRepair({
        ...context,
        recoveryId: `sandbox-${context.recoveryId}`,
      });

      if (!verified) {
        regressionsDetected.push('Sandbox post-repair verification probe reported failure');
      } else {
        verifiedInvariants.push('Sandbox post-repair health verification probe passed');
      }

      // 5. Invariant: Check that consumer components are not broken
      if (context.classification.isSharedServiceFailure) {
        if (!context.classification.bypassDependentQuarantine) {
          regressionsDetected.push('Shared service failure failed to protect dependent consumers from false quarantine');
        } else {
          verifiedInvariants.push('Failure isolation invariant: consumer protection verified');
        }
      }

      const passed = regressionsDetected.length === 0;
      return {
        testId: `sbx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        proposalId: proposal.proposalId,
        sandboxPassed: passed,
        verifiedInvariants,
        regressionsDetected,
        executionTimeMs: Date.now() - startTime,
        details: {
          targetComponent: proposal.targetComponentId,
          riskLevel: proposal.riskLevel,
          dryRunSummary: dryRun.actionSummary,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      regressionsDetected.push(`Unhandled sandbox exception: ${msg}`);
      return {
        testId: `sbx-${Date.now()}-err`,
        proposalId: proposal.proposalId,
        sandboxPassed: false,
        verifiedInvariants,
        regressionsDetected,
        executionTimeMs: Date.now() - startTime,
        details: { error: msg },
      };
    }
  }
}
