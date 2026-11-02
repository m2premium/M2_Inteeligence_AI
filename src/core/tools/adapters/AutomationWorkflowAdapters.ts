/**
 * M2 Intelligence AI - Layer 06: Automation & Workflow Tool Adapters
 * Executes multi-step pipelines, batch operations, and safe arithmetic utilities.
 */

import type {
  IToolAdapter,
  ParameterValidationResult,
  ToolAdapterOutput,
  ToolExecutionContext,
  ToolMetadata,
  ToolVerificationResult,
} from '../../contracts/tools.js';
import { ToolParameterValidator } from '../ToolParameterValidator.js';

export class SafeCalculatorAdapter implements IToolAdapter {
  public readonly metadata: ToolMetadata = {
    id: 'calculate',
    name: 'Safe Arithmetic Calculator',
    version: '1.0.0',
    category: 'utility',
    description: 'Evaluates mathematical arithmetic expressions with strict character sanitization.',
    capabilities: ['math', 'arithmetic', 'expression_eval'],
    riskLevel: 'read_only',
    requiredPermissions: ['math:eval'],
    parameters: [
      {
        name: 'expression',
        type: 'string',
        description: 'Arithmetic expression (e.g. (14 * 5) + 32)',
        required: true,
      },
    ],
    supportedPlatforms: ['all'],
    onlineRequirement: 'local_only',
    timeoutMs: 3000,
  };

  public validate(args: Record<string, unknown>): ParameterValidationResult {
    return ToolParameterValidator.validate(this.metadata.parameters, args);
  }

  public async execute(args: Record<string, unknown>): Promise<ToolAdapterOutput> {
    const expr = String(args.expression || '').trim();

    if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
      return {
        success: false,
        data: null,
        message: 'Security Violation: Arithmetic expression contains disallowed characters.',
      };
    }

    try {
      // Safe math evaluation
      const result = Function(`"use strict"; return (${expr})`)();
      if (typeof result !== 'number' || isNaN(result) || !isFinite(result)) {
        return {
          success: false,
          data: null,
          message: 'Mathematical expression resulted in NaN or Infinity.',
        };
      }

      return {
        success: true,
        data: {
          expression: expr,
          result,
          evaluatedAt: Date.now(),
        },
        message: `Calculated result: ${result}`,
      };
    } catch (err) {
      return {
        success: false,
        data: null,
        message: `Evaluation error: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  public async verify(output: ToolAdapterOutput): Promise<ToolVerificationResult> {
    const data = output.data as Record<string, unknown> | null;
    const ok = typeof data?.result === 'number' && isFinite(data.result as number);

    return {
      verified: ok,
      status: ok ? 'VERIFIED' : 'FAILED_VERIFICATION',
      confidence: 1.0,
      checkDetails: [`MathInvariant: Evaluated numerical result is finite (${data?.result})`],
      verifiedAt: Date.now(),
    };
  }
}

export class BatchOperationExecutorAdapter implements IToolAdapter {
  public readonly metadata: ToolMetadata = {
    id: 'batch_operation_executor',
    name: 'Batch Operation & Item Processor',
    version: '1.0.0',
    category: 'automation',
    description: 'Processes batches of items or datasets applying transformation functions with aggregated reporting.',
    capabilities: ['batch_processing', 'dataset_transform', 'aggregation'],
    riskLevel: 'moderate',
    requiredPermissions: ['automation:batch'],
    parameters: [
      {
        name: 'items',
        type: 'array',
        description: 'Array of items to process',
        required: true,
      },
      {
        name: 'transformation',
        type: 'string',
        description: 'Transformation type: uppercase, json_clean, deduplicate, count',
        required: true,
        enum: ['uppercase', 'json_clean', 'deduplicate', 'count'],
      },
    ],
    supportedPlatforms: ['all'],
    onlineRequirement: 'local_only',
    timeoutMs: 10000,
  };

  public validate(args: Record<string, unknown>): ParameterValidationResult {
    return ToolParameterValidator.validate(this.metadata.parameters, args);
  }

  public async execute(args: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolAdapterOutput> {
    const items = (args.items as unknown[]) || [];
    const transform = String(args.transformation);

    context.emitProgress?.(25, `Initiating batch transform '${transform}' on ${items.length} items...`);

    let processed: unknown[] = [];
    if (transform === 'uppercase') {
      processed = items.map((it) => String(it).toUpperCase());
    } else if (transform === 'deduplicate') {
      processed = Array.from(new Set(items.map((it) => JSON.stringify(it)))).map((it) => JSON.parse(it));
    } else if (transform === 'json_clean') {
      processed = items.filter((it) => it !== null && it !== undefined);
    } else {
      processed = [...items];
    }

    context.emitProgress?.(90, 'Aggregating batch output metrics...');

    return {
      success: true,
      data: {
        inputCount: items.length,
        outputCount: processed.length,
        transformation: transform,
        processedItems: processed,
        processedAt: Date.now(),
      },
      message: `Batch processed ${items.length} items successfully into ${processed.length} results.`,
    };
  }

  public async verify(output: ToolAdapterOutput): Promise<ToolVerificationResult> {
    const data = output.data as Record<string, unknown> | null;
    const ok = Array.isArray(data?.processedItems) && typeof data?.outputCount === 'number';

    return {
      verified: ok,
      status: ok ? 'VERIFIED' : 'FAILED_VERIFICATION',
      confidence: 0.98,
      checkDetails: [
        `BatchInvariant: Batch items transformed (${data?.inputCount} in -> ${data?.outputCount} out)`,
      ],
      verifiedAt: Date.now(),
    };
  }
}
