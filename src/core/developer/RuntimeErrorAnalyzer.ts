/**
 * Layer 07: Runtime & Error Analysis Subsystem
 *
 * Parses stack traces, extracts error locations, determines root cause
 * mechanisms, and synthesizes candidate repair patches.
 */

import type { RuntimeErrorDiagnostic } from '../contracts/developer.js';

export class RuntimeErrorAnalyzer {
  public diagnose(input: {
    errorName: string;
    message: string;
    stackTrace?: string;
    codeSnippet?: string;
  }): RuntimeErrorDiagnostic {
    const parsedLocation = this.parseStackLocation(input.stackTrace);
    let rootCause = 'Unknown runtime exception.';
    let confidence = 0.5;
    const recommendedRepairs: Array<RuntimeErrorDiagnostic['recommendedRepairs'][number]> = [];

    const errName = input.errorName || 'Error';
    const msg = input.message || '';

    // 1. TypeError: Cannot read properties of undefined/null
    if (msg.includes('Cannot read properties of undefined') || msg.includes('is not a function') || msg.includes('NullPointerException')) {
      rootCause = 'Attempted property access or invocation on an undefined or null reference.';
      confidence = 0.95;

      const propMatch = msg.match(/reading '([^']+)'/);
      const propName = propMatch ? propMatch[1] : 'property';

      if (parsedLocation) {
        recommendedRepairs.push({
          id: 'patch-null-safe-access',
          description: `Add optional chaining (?.) or defensive guard before accessing '${propName}'.`,
          targetFile: parsedLocation.file,
          proposedDiff: `@@ -${parsedLocation.line},1 +${parsedLocation.line},1 @@\n- target.${propName}\n+ target?.${propName} ?? defaultValue`,
        });
      }
    }
    // 2. SyntaxError: Unexpected token
    else if (errName.includes('SyntaxError') || msg.includes('Unexpected token')) {
      rootCause = 'Malformed syntax, unmatched bracket, trailing comma, or invalid JSON payload.';
      confidence = 0.9;

      if (parsedLocation) {
        recommendedRepairs.push({
          id: 'patch-syntax-balance',
          description: 'Verify matching parentheses, braces, and JSON syntax validity.',
          targetFile: parsedLocation.file,
          proposedDiff: `@@ -${parsedLocation.line},1 +${parsedLocation.line},1 @@\n- // verify matching brackets/commas\n+ // validated balanced syntax`,
        });
      }
    }
    // 3. Module / Import Not Found
    else if (msg.includes('Cannot find module') || msg.includes('Failed to resolve import')) {
      rootCause = 'Unresolved dependency or incorrect relative import specifier.';
      confidence = 0.92;

      const modMatch = msg.match(/(?:module|import)\s+['"]?([^'"\s]+)['"]?/);
      const moduleName = modMatch ? modMatch[1] : 'target-package';

      if (parsedLocation) {
        recommendedRepairs.push({
          id: 'patch-import-resolution',
          description: `Add '${moduleName}' to package manifest or correct relative path resolution.`,
          targetFile: parsedLocation.file,
          proposedDiff: `@@ -1,1 +1,2 @@\n+ // Ensure ${moduleName} is declared in package.json\n import ... from '${moduleName}';`,
        });
      }
    }
    // 4. Async / Unhandled Promise Rejection
    else if (msg.includes('UnhandledPromiseRejection') || msg.includes('await is only valid')) {
      rootCause = 'Uncaught asynchronous rejection or missing async modifier on caller function.';
      confidence = 0.88;

      if (parsedLocation) {
        recommendedRepairs.push({
          id: 'patch-async-try-catch',
          description: 'Wrap asynchronous call in a try/catch block or ensure function is declared async.',
          targetFile: parsedLocation.file,
          proposedDiff: `@@ -${parsedLocation.line},1 +${parsedLocation.line},3 @@\n+ try {\n    await operation();\n+ } catch (err) { console.error(err); }`,
        });
      }
    }

    return {
      errorName: errName,
      message: msg,
      stackTrace: input.stackTrace,
      parsedLocation,
      rootCauseDiagnosis: rootCause,
      confidenceScore: confidence,
      recommendedRepairs,
    };
  }

  private parseStackLocation(stackTrace?: string): { file: string; line: number; column?: number } | undefined {
    if (!stackTrace) return undefined;

    // Pattern: at FunctionName (path/to/file.ts:45:12) or at path/to/file.ts:45:12
    const lines = stackTrace.split('\n');
    for (const line of lines) {
      const match = line.match(/(?:at\s+(?:.*?\s+\()?)?([a-zA-Z0-9_\-./]+\.[a-zA-Z0-9]+):(\d+)(?::(\d+))?\)?/);
      if (match) {
        const file = match[1];
        if (!file.includes('node_modules') && !file.includes('internal/')) {
          return {
            file,
            line: parseInt(match[2], 10),
            column: match[3] ? parseInt(match[3], 10) : undefined,
          };
        }
      }
    }

    return undefined;
  }
}
