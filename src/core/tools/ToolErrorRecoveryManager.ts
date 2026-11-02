/**
 * M2 Intelligence AI - Layer 06: Tool Error Recovery & Classification Manager
 * Classifies errors into standard taxonomy and provides recovery hooks and retry policies.
 */

import type {
  IToolAdapter,
  ToolAdapterOutput,
  ToolErrorCode,
  ToolExecutionContext,
  ToolExecutionError,
} from '../contracts/tools.js';

export class ToolErrorRecoveryManager {
  /**
   * Classifies an unhandled exception or failed result into a structured ToolExecutionError.
   */
  public static classifyError(
    err: unknown,
    context?: { isOnline?: boolean; wasCancelled?: boolean; wasTimeout?: boolean }
  ): ToolExecutionError {
    if (context?.wasCancelled) {
      return {
        code: 'CANCELLED',
        message: 'Tool execution was cancelled by the caller or user.',
        retryable: false,
        suggestedRecovery: 'Re-trigger tool execution if needed.',
      };
    }

    if (context?.wasTimeout) {
      return {
        code: 'EXECUTION_TIMEOUT',
        message: 'Tool execution exceeded the maximum allotted timeout.',
        retryable: true,
        suggestedRecovery: 'Retry with an increased timeout limit or smaller input scope.',
      };
    }

    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();

    if (lower.includes('offline') || lower.includes('no internet') || context?.isOnline === false) {
      return {
        code: 'NETWORK_OFFLINE',
        message: `Offline environment error: ${msg}`,
        retryable: true,
        suggestedRecovery: 'Wait for network restoration or switch to an offline-capable tool alternative.',
      };
    }

    if (lower.includes('permission') || lower.includes('unauthorized') || lower.includes('forbidden') || lower.includes('denied')) {
      return {
        code: 'PERMISSION_DENIED',
        message: `Security boundary error: ${msg}`,
        retryable: false,
        suggestedRecovery: 'Request elevated permissions or modify policy rule in Layer 11 Permissions Engine.',
      };
    }

    if (lower.includes('approval rejected') || lower.includes('user rejected')) {
      return {
        code: 'USER_APPROVAL_REJECTED',
        message: 'Explicit operator authorization was rejected.',
        retryable: false,
        suggestedRecovery: 'Review required changes with operator before retrying.',
      };
    }

    if (lower.includes('parameter') || lower.includes('missing') || lower.includes('invalid argument')) {
      return {
        code: 'PARAMETER_VALIDATION_FAILED',
        message: `Parameter schema failure: ${msg}`,
        retryable: false,
        suggestedRecovery: 'Review parameter schema and provide required arguments with matching types.',
      };
    }

    if (lower.includes('not found') || lower.includes('enoent') || lower.includes('404')) {
      return {
        code: 'RESOURCE_NOT_FOUND',
        message: `Target resource missing: ${msg}`,
        retryable: false,
        suggestedRecovery: 'Verify the resource identifier, path, or query parameters exist.',
      };
    }

    if (lower.includes('rate limit') || lower.includes('429') || lower.includes('too many requests')) {
      return {
        code: 'RATE_LIMITED',
        message: `Rate limiting detected: ${msg}`,
        retryable: true,
        suggestedRecovery: 'Apply exponential backoff retry and reduce request frequency.',
      };
    }

    if (lower.includes('verification') || lower.includes('post-condition')) {
      return {
        code: 'VERIFICATION_FAILED',
        message: `Execution verification failed: ${msg}`,
        retryable: true,
        suggestedRecovery: 'Inspect output verification details and post-condition constraints.',
      };
    }

    return {
      code: 'ADAPTER_CRASH',
      message: `Internal adapter failure: ${msg}`,
      retryable: true,
      suggestedRecovery: 'Inspect adapter implementation logs or use fallback alternative.',
    };
  }

  /**
   * Executes an adapter action with timeout, cancellation signal, and automatic retries.
   */
  public async executeWithResilience(
    adapter: IToolAdapter,
    params: Record<string, unknown>,
    context: ToolExecutionContext
  ): Promise<{
    output: ToolAdapterOutput;
    retryCount: number;
    error?: ToolExecutionError;
  }> {
    const maxRetries = adapter.metadata.maxRetries ?? 2;
    const timeoutMs = adapter.metadata.timeoutMs ?? 20000;
    let attempt = 0;
    let lastError: ToolExecutionError | undefined;

    while (attempt <= maxRetries) {
      if (context.signal?.aborted) {
        const err = ToolErrorRecoveryManager.classifyError(new Error('Aborted'), { wasCancelled: true });
        return {
          output: { success: false, data: null, message: err.message },
          retryCount: attempt,
          error: err,
        };
      }

      try {
        // Execute with timeout promise race
        const execPromise = adapter.execute(params, context);
        let timeoutHandle: any;

        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error(`Execution timed out after ${timeoutMs}ms`));
          }, timeoutMs);
        });

        const output = await Promise.race([execPromise, timeoutPromise]).finally(() => {
          clearTimeout(timeoutHandle);
        });

        if (output.success) {
          return { output, retryCount: attempt };
        } else {
          lastError = ToolErrorRecoveryManager.classifyError(
            new Error(output.message || 'Adapter returned unspecific failure')
          );
        }
      } catch (err) {
        const isTimeout = String(err).includes('timed out');
        lastError = ToolErrorRecoveryManager.classifyError(err, {
          isOnline: context.isOnline,
          wasCancelled: context.signal?.aborted,
          wasTimeout: isTimeout,
        });
      }

      attempt++;
      if (attempt <= maxRetries && lastError?.retryable) {
        // Exponential backoff
        const delayMs = Math.min(1000 * Math.pow(2, attempt - 1), 4000);
        context.emitProgress?.(
          Math.min(90, 10 + attempt * 20),
          `Attempt ${attempt} failed with ${lastError.code}. Retrying in ${delayMs}ms...`
        );
        await new Promise((res) => setTimeout(res, delayMs));
      } else {
        break;
      }
    }

    return {
      output: {
        success: false,
        data: null,
        message: lastError?.message || 'Execution failed after retries',
      },
      retryCount: attempt,
      error: lastError,
    };
  }
}
