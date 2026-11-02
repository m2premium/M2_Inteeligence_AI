/**
 * Task Dependency Manager (DAG Engine)
 *
 * Handles:
 * 1. Directed Acyclic Graph (DAG) construction and cycle detection
 * 2. Topological sort into sequential and parallel batch execution phases
 * 3. Step dependency satisfaction checks
 * 4. Context variable resolution ($ctx.steps.id.output.path, $ctx.inputs.param)
 * 5. Conditional branching evaluation (equals, contains, greater_than, is_truthy, etc.)
 */

import type {
  WorkflowStepDefinition,
  StepCondition,
  WorkflowExecutionContext,
} from '../contracts/automation.js';

export interface TopologicalPlan {
  readonly batches: readonly (readonly string[])[];
  readonly hasCycle: boolean;
  readonly cyclePath?: readonly string[];
}

export class TaskDependencyManager {
  /**
   * Builds execution batches using Kahn's algorithm for topological sorting.
   * Steps in the same batch have all dependencies satisfied and can run in parallel.
   */
  public computeExecutionOrder(steps: readonly WorkflowStepDefinition[]): TopologicalPlan {
    const stepMap = new Map<string, WorkflowStepDefinition>();
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>(); // stepId -> steps that depend on stepId

    for (const step of steps) {
      stepMap.set(step.id, step);
      inDegree.set(step.id, 0);
      adjacency.set(step.id, []);
    }

    for (const step of steps) {
      const deps = step.dependsOn ?? [];
      for (const depId of deps) {
        if (!stepMap.has(depId)) {
          throw new Error(`Step '${step.id}' depends on non-existent step '${depId}'.`);
        }
        adjacency.get(depId)!.push(step.id);
        inDegree.set(step.id, (inDegree.get(step.id) ?? 0) + 1);
      }
    }

    // Queue of steps with in-degree 0
    let currentBatch: string[] = [];
    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) {
        currentBatch.push(id);
      }
    }

    const batches: string[][] = [];
    let processedCount = 0;

    while (currentBatch.length > 0) {
      batches.push(currentBatch);
      processedCount += currentBatch.length;

      const nextBatch: string[] = [];
      for (const stepId of currentBatch) {
        const dependentStepIds = adjacency.get(stepId) ?? [];
        for (const depId of dependentStepIds) {
          const newDeg = (inDegree.get(depId) ?? 1) - 1;
          inDegree.set(depId, newDeg);
          if (newDeg === 0) {
            nextBatch.push(depId);
          }
        }
      }
      currentBatch = nextBatch;
    }

    if (processedCount < steps.length) {
      // Cycle detected
      return {
        batches: [],
        hasCycle: true,
        cyclePath: Array.from(inDegree.entries())
          .filter(([_, deg]) => deg > 0)
          .map(([id]) => id),
      };
    }

    return {
      batches,
      hasCycle: false,
    };
  }

  /**
   * Resolves a dotted context string like "$ctx.steps.analyze.output.status"
   * or "$ctx.inputs.targetDevice" against the execution context.
   */
  public resolveContextValue(path: string, context: WorkflowExecutionContext): unknown {
    if (!path.startsWith('$ctx.')) {
      return path; // Literal value
    }

    const parts = path.substring(5).split('.'); // Remove '$ctx.'
    let current: any = context;

    for (const part of parts) {
      if (current === undefined || current === null) {
        return undefined;
      }
      current = current[part];
    }

    return current;
  }

  /**
   * Maps step input parameter templates to resolved values from context.
   */
  public resolveStepInputs(
    step: WorkflowStepDefinition,
    context: WorkflowExecutionContext
  ): Record<string, unknown> {
    const resolved: Record<string, unknown> = { ...(step.parameters ?? {}) };

    if (step.inputMappings) {
      for (const [paramName, templateExpr] of Object.entries(step.inputMappings)) {
        if (typeof templateExpr === 'string' && templateExpr.startsWith('$ctx.')) {
          resolved[paramName] = this.resolveContextValue(templateExpr, context);
        } else {
          resolved[paramName] = templateExpr;
        }
      }
    }

    return resolved;
  }

  /**
   * Evaluates conditional branching for a step.
   * If condition is false, the step is skipped.
   */
  public evaluateCondition(condition: StepCondition, context: WorkflowExecutionContext): boolean {
    const actualValue = this.resolveContextValue(condition.field, context);
    const expectedValue = condition.value;

    switch (condition.operator) {
      case 'equals':
        return actualValue === expectedValue;
      case 'not_equals':
        return actualValue !== expectedValue;
      case 'contains':
        if (typeof actualValue === 'string' && typeof expectedValue === 'string') {
          return actualValue.includes(expectedValue);
        }
        if (Array.isArray(actualValue)) {
          return actualValue.includes(expectedValue);
        }
        return false;
      case 'not_contains':
        if (typeof actualValue === 'string' && typeof expectedValue === 'string') {
          return !actualValue.includes(expectedValue);
        }
        if (Array.isArray(actualValue)) {
          return !actualValue.includes(expectedValue);
        }
        return true;
      case 'greater_than':
        return Number(actualValue) > Number(expectedValue);
      case 'less_than':
        return Number(actualValue) < Number(expectedValue);
      case 'is_truthy':
        return Boolean(actualValue);
      case 'is_falsy':
        return !actualValue;
      default:
        return true;
    }
  }
}
