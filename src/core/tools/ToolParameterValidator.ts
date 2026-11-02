/**
 * M2 Intelligence AI - Layer 06: Tool Parameter Validator
 * Validates and sanitizes tool arguments against declared parameter schemas.
 */

import type { ParameterValidationResult, ToolParameterSchema } from '../contracts/tools.js';

export class ToolParameterValidator {
  public static validate(
    schemas: readonly ToolParameterSchema[],
    args: Record<string, unknown>
  ): ParameterValidationResult {
    const errors: string[] = [];
    const sanitized: Record<string, unknown> = {};

    for (const schema of schemas) {
      const val = args[schema.name];

      // Check required
      if (val === undefined || val === null || val === '') {
        if (schema.required) {
          if (schema.default !== undefined) {
            sanitized[schema.name] = schema.default;
          } else {
            errors.push(`Missing required parameter '${schema.name}'.`);
          }
        } else if (schema.default !== undefined) {
          sanitized[schema.name] = schema.default;
        }
        continue;
      }

      // Check type
      switch (schema.type) {
        case 'string':
          if (typeof val !== 'string') {
            errors.push(`Parameter '${schema.name}' must be a string (got ${typeof val}).`);
          } else {
            if (schema.pattern) {
              const regex = new RegExp(schema.pattern);
              if (!regex.test(val)) {
                errors.push(`Parameter '${schema.name}' does not match required pattern ${schema.pattern}.`);
              }
            }
            if (schema.enum && !schema.enum.includes(val)) {
              errors.push(
                `Parameter '${schema.name}' value '${val}' is not in allowed values: [${schema.enum.join(', ')}].`
              );
            }
            sanitized[schema.name] = val;
          }
          break;

        case 'number':
          const num = Number(val);
          if (isNaN(num)) {
            errors.push(`Parameter '${schema.name}' must be a valid number.`);
          } else {
            if (schema.min !== undefined && num < schema.min) {
              errors.push(`Parameter '${schema.name}' value ${num} is less than minimum ${schema.min}.`);
            }
            if (schema.max !== undefined && num > schema.max) {
              errors.push(`Parameter '${schema.name}' value ${num} exceeds maximum ${schema.max}.`);
            }
            if (schema.enum && !schema.enum.includes(num)) {
              errors.push(
                `Parameter '${schema.name}' value ${num} is not in allowed values: [${schema.enum.join(', ')}].`
              );
            }
            sanitized[schema.name] = num;
          }
          break;

        case 'boolean':
          if (typeof val === 'boolean') {
            sanitized[schema.name] = val;
          } else if (val === 'true' || val === '1' || val === 1) {
            sanitized[schema.name] = true;
          } else if (val === 'false' || val === '0' || val === 0) {
            sanitized[schema.name] = false;
          } else {
            errors.push(`Parameter '${schema.name}' must be a boolean.`);
          }
          break;

        case 'array':
          if (!Array.isArray(val)) {
            errors.push(`Parameter '${schema.name}' must be an array.`);
          } else {
            sanitized[schema.name] = val;
          }
          break;

        case 'object':
          if (typeof val !== 'object' || val === null || Array.isArray(val)) {
            errors.push(`Parameter '${schema.name}' must be an object.`);
          } else {
            sanitized[schema.name] = val;
          }
          break;
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      sanitizedParams: sanitized,
    };
  }
}
