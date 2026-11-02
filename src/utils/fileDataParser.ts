/**
 * M2 Intelligence AI - File Data Parser & Archive Inspection Engine
 * Parses uploaded CSV, Excel (.xlsx, .xls), TSV, JSON, and ZIP archives client-side
 * into verified structured rows for the M2 Pivot Analysis & Visualization Engine.
 */

import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { DatasetRegistry, classifyColumn, auditDatasetIntegrity } from '../core/registry/DatasetRegistry.js';

export interface VerificationPipelineStep {
  readonly id: string;
  readonly label: string;
  readonly status: 'pending' | 'in_progress' | 'success' | 'error';
  readonly details?: string;
}

export interface VerificationReport {
  readonly success: boolean;
  readonly steps: VerificationPipelineStep[];
  readonly datasets: ParsedFileResult[];
  readonly error?: string;
}

export interface ParsedFileResult {
  fileName: string;
  fileSizeFormatted: string;
  rowCount: number;
  columnNames: string[];
  rows: Record<string, unknown>[];
  format: 'csv' | 'excel' | 'json' | 'tsv' | 'text' | 'archive';
  rawText: string;
  archiveSource?: string;
  detectedTypes?: Record<string, string>;
  dateColumns?: string[];
  numericColumns?: string[];
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Normalizes raw parsed data rows: converts strings to numbers/dates where unambiguous
 */
export function normalizeRows(rawRows: Record<string, unknown>[]): Record<string, unknown>[] {
  if (rawRows.length === 0) return [];

  const columns = Object.keys(rawRows[0] || {});
  return rawRows.map((row) => {
    const cleanRow: Record<string, unknown> = {};
    for (const col of columns) {
      const val = row[col];
      if (val === null || val === undefined || val === '') {
        cleanRow[col] = null;
      } else if (typeof val === 'string') {
        const trimmed = val.trim();
        // Check if pure numeric
        if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
          const num = Number(trimmed);
          cleanRow[col] = isNaN(num) ? trimmed : num;
        } else if (/^\$?-?[\d,]+(\.\d+)?%?$/.test(trimmed)) {
          // Currency or percent string like "$1,234.50" or "15.5%"
          const cleanNum = trimmed.replace(/[$€£¥,]/g, '').replace(/%$/, '');
          const parsed = Number(cleanNum);
          cleanRow[col] = !isNaN(parsed) && cleanNum !== '' ? parsed : trimmed;
        } else {
          cleanRow[col] = trimmed;
        }
      } else {
        cleanRow[col] = val;
      }
    }
    return cleanRow;
  });
}

/**
 * Parses raw buffer from Excel workbook
 */
export function parseExcelBuffer(buffer: ArrayBuffer, fileName: string, sizeFormatted: string): ParsedFileResult {
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error(`No worksheets found in Excel workbook '${fileName}'.`);
  }
  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });

  if (rawRows.length === 0) {
    throw new Error(`The Excel spreadsheet '${fileName}' contains no data rows.`);
  }

  const normalized = normalizeRows(rawRows);
  const columns = Object.keys(normalized[0] || {});

  return {
    fileName,
    fileSizeFormatted: sizeFormatted,
    rowCount: normalized.length,
    columnNames: columns,
    rows: normalized,
    format: 'excel',
    rawText: JSON.stringify(normalized.slice(0, 50), null, 2),
  };
}

/**
 * Parses JSON string content
 */
export function parseJsonText(text: string, fileName: string, sizeFormatted: string): ParsedFileResult {
  const parsed = JSON.parse(text);

  let rows: Record<string, unknown>[] = [];
  if (Array.isArray(parsed)) {
    rows = parsed.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
  } else if (typeof parsed === 'object' && parsed !== null) {
    for (const key of ['data', 'items', 'rows', 'results', 'values', 'records', 'dataset']) {
      if (Array.isArray(parsed[key]) && parsed[key].length > 0) {
        rows = parsed[key];
        break;
      }
    }
    if (rows.length === 0) {
      rows = [parsed];
    }
  }

  if (rows.length === 0) {
    throw new Error(`JSON in '${fileName}' does not contain an array of data records.`);
  }

  const normalized = normalizeRows(rows);
  const columns = Object.keys(normalized[0] || {});

  return {
    fileName,
    fileSizeFormatted: sizeFormatted,
    rowCount: normalized.length,
    columnNames: columns,
    rows: normalized,
    format: 'json',
    rawText: text.slice(0, 2000),
  };
}

/**
 * Parses CSV or TSV string content
 */
export function parseDelimitedText(text: string, fileName: string, sizeFormatted: string, format: 'csv' | 'tsv' | 'text'): ParsedFileResult {
  if (!text.trim()) {
    throw new Error(`File '${fileName}' is completely empty.`);
  }

  const workbook = XLSX.read(text, { type: 'string' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });

  if (rawRows.length === 0) {
    throw new Error(`No structured tabular rows could be parsed from '${fileName}'.`);
  }

  const normalized = normalizeRows(rawRows);
  const columns = Object.keys(normalized[0] || {});

  return {
    fileName,
    fileSizeFormatted: sizeFormatted,
    rowCount: normalized.length,
    columnNames: columns,
    rows: normalized,
    format,
    rawText: text.slice(0, 2000),
  };
}

/**
 * Inspects and extracts all supported tabular datasets from a ZIP archive
 */
export async function parseZipArchive(file: File): Promise<ParsedFileResult[]> {
  const zip = new JSZip();
  const buffer = await file.arrayBuffer();
  const loadedZip = await zip.loadAsync(buffer);
  const results: ParsedFileResult[] = [];
  const errors: string[] = [];

  const supportedExts = ['.csv', '.xlsx', '.xls', '.json', '.tsv', '.txt'];

  const filesInZip: { path: string; file: JSZip.JSZipObject }[] = [];
  loadedZip.forEach((relativePath, zipEntry) => {
    if (!zipEntry.dir) {
      const lower = relativePath.toLowerCase();
      // Skip system or macOS metadata files (__MACOSX, .DS_Store)
      if (!lower.includes('__macosx') && !lower.endsWith('.ds_store')) {
        if (supportedExts.some((ext) => lower.endsWith(ext))) {
          filesInZip.push({ path: relativePath, file: zipEntry });
        }
      }
    }
  });

  if (filesInZip.length === 0) {
    throw new Error(`No supported tabular data files (.csv, .xlsx, .json, .tsv) found in ZIP archive '${file.name}'.`);
  }

  for (const item of filesInZip) {
    const ext = item.path.split('.').pop()?.toLowerCase() || '';
    const cleanFileName = item.path.split('/').pop() || item.path;

    try {
      if (ext === 'xlsx' || ext === 'xls') {
        const fileBuffer = await item.file.async('arraybuffer');
        const parsed = parseExcelBuffer(fileBuffer, cleanFileName, formatBytes(fileBuffer.byteLength));
        parsed.archiveSource = file.name;
        results.push(parsed);
      } else if (ext === 'json') {
        const text = await item.file.async('string');
        const parsed = parseJsonText(text, cleanFileName, formatBytes(text.length));
        parsed.archiveSource = file.name;
        results.push(parsed);
      } else {
        const text = await item.file.async('string');
        const parsed = parseDelimitedText(text, cleanFileName, formatBytes(text.length), ext === 'tsv' ? 'tsv' : 'csv');
        parsed.archiveSource = file.name;
        results.push(parsed);
      }
    } catch (err) {
      errors.push(`${cleanFileName}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (results.length === 0) {
    throw new Error(`Failed to parse datasets from ZIP archive '${file.name}': ${errors.join('; ')}`);
  }

  return results;
}

/**
 * Main file upload parser supporting ZIP, CSV, XLSX, XLS, JSON, TSV
 */
export async function parseUploadedFile(file: File): Promise<ParsedFileResult[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const sizeFormatted = formatBytes(file.size);

  if (ext === 'zip') {
    return parseZipArchive(file);
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const parsed = parseExcelBuffer(buffer, file.name, sizeFormatted);
    return [parsed];
  }

  if (ext === 'json') {
    const text = await file.text();
    const parsed = parseJsonText(text, file.name, sizeFormatted);
    return [parsed];
  }

  // Delimited text (CSV, TSV, TXT)
  const text = await file.text();
  const parsed = parseDelimitedText(text, file.name, sizeFormatted, ext === 'tsv' ? 'tsv' : 'csv');
  return [parsed];
}

/**
 * Parses directly pasted JSON text
 */
export function parsePastedJson(jsonText: string, datasetName = 'Pasted JSON Dataset'): ParsedFileResult {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    throw new Error('Pasted JSON text is empty. Please paste valid JSON data.');
  }

  const parsed = parseJsonText(trimmed, datasetName, formatBytes(trimmed.length));
  return parsed;
}

/**
 * Registers parsed file results into the centralized DatasetRegistry
 */
export function registerParsedDatasets(parsedList: ParsedFileResult[]): void {
  const registry = DatasetRegistry.getInstance();
  for (const parsed of parsedList) {
    registry.registerDataset({
      name: parsed.fileName,
      fileName: parsed.fileName,
      format: parsed.format,
      fileSizeFormatted: parsed.fileSizeFormatted,
      rowCount: parsed.rowCount,
      columnNames: parsed.columnNames,
      rows: parsed.rows,
    });
  }
}
