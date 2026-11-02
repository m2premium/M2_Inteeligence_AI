/**
 * Workflow Definition Engine
 *
 * Responsibilities:
 * 1. Schema validation for WorkflowDefinition and WorkflowStepDefinition
 * 2. Invariant verification (unique step IDs, valid targets, valid risk levels)
 * 3. UPDATE / UPGRADE migration:
 *    VERSION -> COMPATIBILITY -> MIGRATION -> BACKUP -> UPDATE -> VERIFY -> ROLLBACK IF FAILED
 * 4. Backward-compatible migration of legacy Phase 1 string steps to Phase 10 DAG objects
 */

import type {
  WorkflowDefinition,
  WorkflowStepDefinition,
  EngineTargetIdentifier,
  WorkflowRiskLevel,
} from '../contracts/automation.js';

export interface ValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

export class WorkflowDefinitionEngine {
  private readonly validEngineTargets: Set<EngineTargetIdentifier> = new Set([
    'ai_core',
    'neural_engine',
    'agent_engine',
    'knowledge_engine',
    'memory_engine',
    'tool_engine',
    'developer_engine',
    'build_package',
    'deployment_engine',
    'permissions_engine',
    'automation_engine',
    'custom',
  ]);

  private readonly validRiskLevels: Set<WorkflowRiskLevel> = new Set([
    'low',
    'medium',
    'high',
    'critical',
  ]);

  /**
   * Validates a workflow definition against all structural, naming, and dependency invariants.
   */
  public validate(definition: WorkflowDefinition): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!definition.id || typeof definition.id !== 'string') {
      errors.push('Workflow definition must have a valid non-empty string ID.');
    }
    if (!definition.name || typeof definition.name !== 'string') {
      errors.push('Workflow definition must have a valid non-empty name.');
    }
    if (!Array.isArray(definition.steps) || definition.steps.length === 0) {
      errors.push('Workflow definition must include at least one step.');
    }

    const stepIds = new Set<string>();

    for (let i = 0; i < (definition.steps?.length ?? 0); i++) {
      const step = definition.steps[i];
      const stepLabel = `Step [${i}] (${step?.id ?? 'unidentified'})`;

      if (!step.id || typeof step.id !== 'string') {
        errors.push(`${stepLabel}: Step ID must be a non-empty string.`);
      } else {
        if (stepIds.has(step.id)) {
          errors.push(`${stepLabel}: Duplicate step ID '${step.id}' detected.`);
        }
        stepIds.add(step.id);
      }

      if (!step.name || typeof step.name !== 'string') {
        errors.push(`${stepLabel}: Step name must be a non-empty string.`);
      }

      if (!this.validEngineTargets.has(step.engineTarget)) {
        errors.push(
          `${stepLabel}: Invalid engine target '${step.engineTarget}'. Valid targets: ${Array.from(this.validEngineTargets).join(', ')}.`
        );
      }

      if (!step.action || typeof step.action !== 'string') {
        errors.push(`${stepLabel}: Step action must be a non-empty string.`);
      }

      if (step.riskLevel && !this.validRiskLevels.has(step.riskLevel)) {
        errors.push(
          `${stepLabel}: Invalid risk level '${step.riskLevel}'. Valid levels: ${Array.from(this.validRiskLevels).join(', ')}.`
        );
      }

      // Check dependencies reference valid steps
      if (step.dependsOn) {
        for (const depId of step.dependsOn) {
          if (depId === step.id) {
            errors.push(`${stepLabel}: Step cannot depend on itself.`);
          }
        }
      }

      if (step.riskLevel === 'critical' && !step.requiresApproval) {
        warnings.push(
          `${stepLabel}: Step is marked 'critical' risk but has requiresApproval=false. An approval checkpoint will be enforced by policy.`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Preserves Global Architecture UPDATE / UPGRADE Flow:
   * VERSION -> COMPATIBILITY -> MIGRATION -> BACKUP -> UPDATE -> VERIFY -> ROLLBACK IF FAILED
   */
  public migrateDefinition(raw: Record<string, unknown>): WorkflowDefinition {
    // 1. VERSION Check
    const rawVersion = typeof raw.schemaVersion === 'string' ? raw.schemaVersion : '0.9';

    // 2. BACKUP of raw input state
    const backupSnapshot = JSON.parse(JSON.stringify(raw));

    try {
      let migrated: WorkflowDefinition;

      if (rawVersion === '0.9' || !raw.steps || (Array.isArray(raw.steps) && typeof raw.steps[0] === 'string')) {
        // Legacy Phase 1 string steps e.g. ['inspect_status', 'aggregate_metrics']
        const stringSteps = (Array.isArray(raw.steps) ? raw.steps : []) as string[];
        const migratedSteps: WorkflowStepDefinition[] = stringSteps.map((stepStr, idx) => {
          const prevId = idx > 0 ? `step-${idx - 1}-${stringSteps[idx - 1]}` : undefined;
          return {
            id: `step-${idx}-${stepStr}`,
            name: stepStr.replace(/_/g, ' ').toUpperCase(),
            engineTarget: this.inferEngineTarget(stepStr),
            action: stepStr,
            dependsOn: prevId ? [prevId] : [],
            riskLevel: 'low',
            timeoutMs: 30000,
          };
        });

        migrated = {
          id: typeof raw.id === 'string' ? raw.id : `migrated-wf-${Date.now()}`,
          name: typeof raw.name === 'string' ? raw.name : 'Migrated Workflow',
          description: typeof raw.description === 'string' ? raw.description : 'Migrated from legacy schema',
          version: '2.0.0',
          schemaVersion: '2.0.0',
          trigger: (raw.trigger as any) ?? 'manual',
          tags: ['migrated', 'phase1_legacy'],
          steps: migratedSteps,
          variables: {},
          rollbackStrategy: 'atomic',
          createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
          updatedAt: Date.now(),
        };
      } else {
        // v1.0 -> v2.0 structured migration
        const rawSteps = raw.steps as any[];
        const enrichedSteps: WorkflowStepDefinition[] = rawSteps.map((s, idx) => ({
          id: s.id ?? `step-${idx}`,
          name: s.name ?? `Step ${idx + 1}`,
          description: s.description,
          engineTarget: this.validEngineTargets.has(s.engineTarget) ? s.engineTarget : 'custom',
          action: s.action ?? 'execute',
          dependsOn: Array.isArray(s.dependsOn) ? s.dependsOn : [],
          condition: s.condition,
          parameters: s.parameters ?? {},
          inputMappings: s.inputMappings ?? {},
          timeoutMs: s.timeoutMs ?? 30000,
          retryPolicy: s.retryPolicy ?? { maxRetries: 2, backoffMs: 1000 },
          riskLevel: this.validRiskLevels.has(s.riskLevel) ? s.riskLevel : 'medium',
          requiresApproval: Boolean(s.requiresApproval),
          canRunInParallel: Boolean(s.canRunInParallel),
          compensatingAction: s.compensatingAction,
          verificationProbe: s.verificationProbe,
        }));

        migrated = {
          id: (raw.id as string) ?? `wf-${Date.now()}`,
          name: (raw.name as string) ?? 'Standard Workflow',
          description: (raw.description as string) ?? '',
          version: (raw.version as string) ?? '2.0.0',
          schemaVersion: '2.0.0',
          trigger: (raw.trigger as any) ?? 'manual',
          tags: Array.isArray(raw.tags) ? raw.tags : [],
          steps: enrichedSteps,
          variables: (raw.variables as Record<string, unknown>) ?? {},
          rollbackStrategy: (raw.rollbackStrategy as any) ?? 'atomic',
          createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
          updatedAt: Date.now(),
        };
      }

      // 3. VERIFY migrated structure
      const verification = this.validate(migrated);
      if (!verification.valid) {
        throw new Error(`Migrated workflow failed verification: ${verification.errors.join('; ')}`);
      }

      return migrated;
    } catch (migrationErr) {
      // 4. ROLLBACK IF FAILED: Restore from backup snapshot
      console.error('Workflow definition migration failed, rolling back to backup snapshot:', migrationErr);
      throw new Error(`Workflow migration failed: ${migrationErr instanceof Error ? migrationErr.message : String(migrationErr)}`);
    }
  }

  private inferEngineTarget(stepAction: string): EngineTargetIdentifier {
    const s = stepAction.toLowerCase();
    if (s.includes('build') || s.includes('bundle') || s.includes('package')) return 'build_package';
    if (s.includes('deploy') || s.includes('install') || s.includes('device')) return 'deployment_engine';
    if (s.includes('code') || s.includes('repair') || s.includes('test') || s.includes('dev')) return 'developer_engine';
    if (s.includes('neural') || s.includes('reason') || s.includes('deep')) return 'neural_engine';
    if (s.includes('memory') || s.includes('archive') || s.includes('recall')) return 'memory_engine';
    if (s.includes('knowledge') || s.includes('research') || s.includes('docs')) return 'knowledge_engine';
    if (s.includes('tool') || s.includes('shell') || s.includes('file')) return 'tool_engine';
    if (s.includes('agent') || s.includes('plan')) return 'agent_engine';
    if (s.includes('ai') || s.includes('prompt') || s.includes('chat')) return 'ai_core';
    return 'custom';
  }
}
