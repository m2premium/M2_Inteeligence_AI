/**
 * M2 Intelligence AI - Phase 17: Data Validator and Cleanser
 * Validates, infers types, identifies missing/conflicting values, and normalizes tabular/structured data.
 */

import type {
  RawVisualizationData,
  DataValidationReport,
  ValidatedDataColumn,
} from '../contracts/visualization.js';

export class DataValidatorAndCleanser {
  public validateAndCleanse(input: RawVisualizationData): DataValidationReport {
    const rawRows = this.extractRawRows(input);
    const warnings: string[] = [];

    if (rawRows.length === 0) {
      return {
        isValid: false,
        rowCount: 0,
        columnCount: 0,
        columns: [],
        missingValuesCount: 0,
        conflictingValuesCount: 0,
        warnings: ['No data rows found in input payload.'],
        cleansedRows: [],
      };
    }

    // 1. Identify all unique columns across all rows
    const columnSet = new Set<string>();
    for (const row of rawRows) {
      if (row && typeof row === 'object') {
        for (const key of Object.keys(row)) {
          columnSet.add(key);
        }
      }
    }
    const columnNames = Array.from(columnSet);

    if (columnNames.length === 0) {
      return {
        isValid: false,
        rowCount: rawRows.length,
        columnCount: 0,
        columns: [],
        missingValuesCount: 0,
        conflictingValuesCount: 0,
        warnings: ['Input rows do not contain structured object keys.'],
        cleansedRows: [],
      };
    }

    // 2. Analyze columns for types, nulls, and conflicts
    let totalMissingValues = 0;
    let totalConflictingValues = 0;
    const validatedColumns: ValidatedDataColumn[] = [];

    for (const colName of columnNames) {
      let nullCount = 0;
      let numberCount = 0;
      let stringCount = 0;
      let dateCount = 0;
      let booleanCount = 0;
      const uniqueValues = new Set<unknown>();
      const sampleValues: unknown[] = [];
      let minVal: number | undefined;
      let maxVal: number | undefined;

      for (const row of rawRows) {
        const val = row[colName];
        if (val === undefined || val === null || val === '') {
          nullCount++;
          continue;
        }

        uniqueValues.add(val);
        if (sampleValues.length < 5) {
          sampleValues.push(val);
        }

        // Check type
        if (typeof val === 'number' && !Number.isNaN(val)) {
          numberCount++;
          minVal = minVal === undefined ? val : Math.min(minVal, val);
          maxVal = maxVal === undefined ? val : Math.max(maxVal, val);
        } else if (typeof val === 'boolean') {
          booleanCount++;
        } else if (typeof val === 'string') {
          // Check if it's a numeric string (e.g. "42.5")
          const numParsed = Number(val);
          if (!Number.isNaN(numParsed) && val.trim() !== '') {
            numberCount++;
            minVal = minVal === undefined ? numParsed : Math.min(minVal, numParsed);
            maxVal = maxVal === undefined ? numParsed : Math.max(maxVal, numParsed);
          } else if (this.isDateString(val)) {
            dateCount++;
          } else {
            stringCount++;
          }
        } else {
          stringCount++;
        }
      }

      totalMissingValues += nullCount;

      // Inferred type decision
      const populatedCount = rawRows.length - nullCount;
      let inferredType: ValidatedDataColumn['inferredType'] = 'string';

      if (populatedCount > 0) {
        if (numberCount / populatedCount > 0.7) {
          inferredType = 'number';
          if (numberCount < populatedCount) {
            totalConflictingValues += (populatedCount - numberCount);
            warnings.push(`Column '${colName}' has mixed types: treated as numeric with ${populatedCount - numberCount} coerced/fallback values.`);
          }
        } else if (dateCount / populatedCount > 0.7) {
          inferredType = 'date';
        } else if (booleanCount / populatedCount > 0.7) {
          inferredType = 'boolean';
        }
      }

      validatedColumns.push({
        name: colName,
        inferredType,
        nullCount,
        uniqueCount: uniqueValues.size,
        sampleValues,
        min: minVal,
        max: maxVal,
      });
    }

    if (totalMissingValues > 0) {
      warnings.push(`Data contains ${totalMissingValues} missing or empty values across ${rawRows.length} rows; null-safe defaults applied.`);
    }

    // 3. Cleanse rows according to inferred types
    const cleansedRows: Record<string, unknown>[] = rawRows.map((row) => {
      const cleansed: Record<string, unknown> = {};
      for (const col of validatedColumns) {
        const rawVal = row[col.name];

        if (rawVal === undefined || rawVal === null || rawVal === '') {
          cleansed[col.name] = col.inferredType === 'number' ? 0 : '';
          continue;
        }

        if (col.inferredType === 'number') {
          if (typeof rawVal === 'number') {
            cleansed[col.name] = Number.isFinite(rawVal) ? rawVal : 0;
          } else {
            const parsed = Number(rawVal);
            cleansed[col.name] = Number.isNaN(parsed) ? 0 : parsed;
          }
        } else if (col.inferredType === 'date') {
          cleansed[col.name] = String(rawVal);
        } else if (col.inferredType === 'boolean') {
          cleansed[col.name] = Boolean(rawVal);
        } else {
          cleansed[col.name] = String(rawVal);
        }
      }
      return cleansed;
    });

    return {
      isValid: cleansedRows.length > 0 && columnNames.length > 0,
      rowCount: cleansedRows.length,
      columnCount: validatedColumns.length,
      columns: validatedColumns,
      missingValuesCount: totalMissingValues,
      conflictingValuesCount: totalConflictingValues,
      warnings,
      cleansedRows,
    };
  }

  private extractRawRows(input: RawVisualizationData): Record<string, unknown>[] {
    const raw = input.rawContent;

    if (Array.isArray(raw)) {
      return raw.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
    }

    if (typeof raw === 'object' && raw !== null) {
      // Check if it's an object with an array property like data: [...], items: [...], results: [...]
      for (const key of ['data', 'items', 'rows', 'results', 'values', 'series']) {
        const candidate = (raw as Record<string, unknown>)[key];
        if (Array.isArray(candidate) && candidate.length > 0) {
          return candidate.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
        }
      }
      // Single object record
      return [raw as Record<string, unknown>];
    }

    if (typeof raw === 'string') {
      const trimmed = raw.trim();

      // Attempt JSON parse
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          return this.extractRawRows({ ...input, rawContent: parsed });
        } catch {
          // Fall through to CSV parser
        }
      }

      // Parse CSV
      return this.parseCsvString(trimmed);
    }

    return [];
  }

  private parseCsvString(csvText: string): Record<string, unknown>[] {
    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];

    const headers = this.parseCsvLine(lines[0]);
    const results: Record<string, unknown>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCsvLine(lines[i]);
      const row: Record<string, unknown> = {};
      for (let j = 0; j < headers.length; j++) {
        const colHeader = headers[j] || `col_${j + 1}`;
        row[colHeader] = values[j] ?? '';
      }
      results.push(row);
    }

    return results;
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }

  private isDateString(val: string): boolean {
    if (val.length < 4 || val.length > 35) return false;
    // Common date patterns like YYYY-MM-DD, YYYY/MM/DD, ISO timestamps, or Q1 2026
    if (/^\d{4}-\d{2}(-\d{2})?/.test(val) || /^\d{4}\/\d{2}(\/\d{2})?/.test(val)) return true;
    if (/^Q[1-4]\s*\d{4}/i.test(val)) return true;
    const parsed = Date.parse(val);
    return !Number.isNaN(parsed) && (val.includes('-') || val.includes('/') || val.includes(':'));
  }
}
