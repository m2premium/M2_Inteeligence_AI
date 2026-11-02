/**
 * M2 Intelligence AI - Centralized Dataset Registry
 * Stores, manages, and validates real uploaded and imported datasets.
 * Enforces strictly real data — no mock or synthetic fallbacks.
 */

export type ColumnDataType =
  | 'Date/Time'
  | 'Numeric'
  | 'Text'
  | 'Boolean'
  | 'Identifier'
  | 'Currency'
  | 'Percentage'
  | 'Unknown';

export interface DatasetIntegrityReport {
  readonly missingValuesCount: number;
  readonly emptyRowCount: number;
  readonly duplicateRowCount: number;
  readonly inconsistentTypeCount: number;
  readonly issues: string[];
}

export interface RegisteredDataset {
  readonly id: string;
  readonly name: string;
  readonly fileName: string;
  readonly format: 'csv' | 'excel' | 'json' | 'tsv' | 'text' | 'archive';
  readonly fileSizeFormatted: string;
  readonly rowCount: number;
  readonly columnNames: string[];
  readonly rows: Record<string, unknown>[];
  readonly uploadTimestamp: number;
  readonly detectedTypes: Record<string, ColumnDataType>;
  readonly dateColumns: string[];
  readonly numericColumns: string[];
  readonly categoricalColumns: string[];
  readonly integrityReport: DatasetIntegrityReport;
}

/**
 * Intelligent field classifier for real uploaded data columns
 */
export function classifyColumn(values: unknown[], colName: string): ColumnDataType {
  const nonNullValues = values.filter((v) => v !== null && v !== undefined && v !== '');
  if (nonNullValues.length === 0) return 'Unknown';

  const lowerName = colName.toLowerCase().trim();

  // Identifier detection (ID, UUID, Key, Code)
  if (
    lowerName === 'id' ||
    lowerName.endsWith('_id') ||
    lowerName.startsWith('id_') ||
    lowerName === 'uuid' ||
    lowerName === 'key' ||
    lowerName === 'code' ||
    lowerName === 'sku'
  ) {
    const isUniqueOrDiscrete = new Set(nonNullValues).size / nonNullValues.length > 0.85;
    if (isUniqueOrDiscrete) return 'Identifier';
  }

  // Boolean detection
  const isAllBoolean = nonNullValues.every(
    (v) =>
      typeof v === 'boolean' ||
      v === 'true' ||
      v === 'false' ||
      v === 'TRUE' ||
      v === 'FALSE' ||
      v === 1 ||
      v === 0
  );
  if (isAllBoolean && new Set(nonNullValues).size <= 2) {
    return 'Boolean';
  }

  // Percentage detection
  if (
    lowerName.includes('pct') ||
    lowerName.includes('percent') ||
    lowerName.includes('rate') ||
    lowerName.includes('margin')
  ) {
    const isPercent = nonNullValues.every((v) => {
      if (typeof v === 'string' && v.trim().endsWith('%')) return true;
      const num = Number(v);
      return !isNaN(num);
    });
    if (isPercent) return 'Percentage';
  }

  // Currency detection
  if (
    lowerName.includes('price') ||
    lowerName.includes('cost') ||
    lowerName.includes('revenue') ||
    lowerName.includes('amount') ||
    lowerName.includes('salary') ||
    lowerName.includes('spend') ||
    lowerName.includes('profit') ||
    lowerName.includes('total') ||
    lowerName.includes('sales')
  ) {
    const hasCurrencySymbols = nonNullValues.some(
      (v) => typeof v === 'string' && /[$€£¥₹]/.test(v)
    );
    const isNumericLike = nonNullValues.every((v) => {
      const clean = typeof v === 'string' ? v.replace(/[$€£¥₹,\s]/g, '') : v;
      return !isNaN(Number(clean));
    });
    if (hasCurrencySymbols || isNumericLike) return 'Currency';
  }

  // Date/Time detection
  const dateNameHint =
    lowerName.includes('date') ||
    lowerName.includes('time') ||
    lowerName.includes('timestamp') ||
    lowerName.includes('created') ||
    lowerName.includes('updated') ||
    lowerName === 'year' ||
    lowerName === 'month' ||
    lowerName === 'day';

  let dateMatchCount = 0;
  for (const val of nonNullValues.slice(0, 30)) {
    if (val instanceof Date) {
      dateMatchCount++;
      continue;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      // ISO-8601, YYYY-MM-DD, MM/DD/YYYY, YYYY/MM/DD
      if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) || /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(trimmed)) {
        const parsed = Date.parse(trimmed);
        if (!isNaN(parsed)) dateMatchCount++;
      }
    } else if (typeof val === 'number' && val > 1000000000 && val < 2500000000000) {
      // Unix timestamp in sec or ms
      dateMatchCount++;
    }
  }

  if (dateMatchCount / Math.min(30, nonNullValues.length) > 0.7 || (dateNameHint && dateMatchCount > 0)) {
    return 'Date/Time';
  }

  // Numeric detection
  let numericCount = 0;
  for (const val of nonNullValues) {
    if (typeof val === 'number') {
      numericCount++;
    } else if (typeof val === 'string') {
      const clean = val.replace(/,/g, '').trim();
      if (clean !== '' && !isNaN(Number(clean))) {
        numericCount++;
      }
    }
  }

  if (numericCount / nonNullValues.length > 0.85) {
    return 'Numeric';
  }

  return 'Text';
}

/**
 * Validates integrity of raw dataset rows
 */
export function auditDatasetIntegrity(
  rows: Record<string, unknown>[],
  columns: string[]
): DatasetIntegrityReport {
  let missingValuesCount = 0;
  let emptyRowCount = 0;
  let duplicateRowCount = 0;
  const issues: string[] = [];
  const rowSignatures = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    let rowEmpty = true;
    let rowSig = '';

    for (const col of columns) {
      const val = row[col];
      if (val === null || val === undefined || val === '') {
        missingValuesCount++;
      } else {
        rowEmpty = false;
        rowSig += `|${String(val)}`;
      }
    }

    if (rowEmpty) {
      emptyRowCount++;
    }

    if (rowSig) {
      if (rowSignatures.has(rowSig)) {
        duplicateRowCount++;
      } else {
        rowSignatures.add(rowSig);
      }
    }
  }

  if (emptyRowCount > 0) {
    issues.push(`${emptyRowCount} completely empty rows detected.`);
  }
  if (duplicateRowCount > 0) {
    issues.push(`${duplicateRowCount} duplicate rows detected in dataset.`);
  }
  if (missingValuesCount > 0) {
    issues.push(`${missingValuesCount} null or missing cell values detected.`);
  }

  return {
    missingValuesCount,
    emptyRowCount,
    duplicateRowCount,
    inconsistentTypeCount: 0,
    issues,
  };
}

const STORAGE_KEY = 'm2_registered_datasets_v1';

export class DatasetRegistry {
  private static instance: DatasetRegistry;
  private readonly datasets: Map<string, RegisteredDataset> = new Map();
  private readonly subscribers: Set<() => void> = new Set();

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): DatasetRegistry {
    if (!DatasetRegistry.instance) {
      DatasetRegistry.instance = new DatasetRegistry();
    }
    return DatasetRegistry.instance;
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const ds of parsed) {
          if (ds && ds.id && Array.isArray(ds.rows)) {
            this.datasets.set(ds.id, ds);
          }
        }
      }
    } catch {
      // Storage unavailable or parsing error; continue with in-memory state
    }
  }

  private saveToStorage(): void {
    try {
      const list = Array.from(this.datasets.values());
      // Guard against quota exceeded by limiting saved rows per dataset in localStorage
      const safeList = list.map((ds) => {
        if (ds.rows.length > 5000) {
          return { ...ds, rows: ds.rows.slice(0, 5000) };
        }
        return ds;
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeList));
    } catch {
      // Ignore quota errors; datasets remain in memory
    }
  }

  public getAllDatasets(): RegisteredDataset[] {
    return Array.from(this.datasets.values()).sort((a, b) => b.uploadTimestamp - a.uploadTimestamp);
  }

  public getDataset(id: string): RegisteredDataset | undefined {
    return this.datasets.get(id);
  }

  public registerDataset(params: {
    name: string;
    fileName: string;
    format: 'csv' | 'excel' | 'json' | 'tsv' | 'text' | 'archive';
    fileSizeFormatted: string;
    rowCount: number;
    columnNames: string[];
    rows: Record<string, unknown>[];
    id?: string;
    uploadTimestamp?: number;
  }): RegisteredDataset {
    const id = params.id || `ds_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const uploadTimestamp = params.uploadTimestamp || Date.now();

    // Perform column classification
    const detectedTypes: Record<string, ColumnDataType> = {};
    const dateColumns: string[] = [];
    const numericColumns: string[] = [];
    const categoricalColumns: string[] = [];

    for (const col of params.columnNames) {
      const sampleVals = params.rows.map((r) => r[col]);
      const classification = classifyColumn(sampleVals, col);
      detectedTypes[col] = classification;

      if (classification === 'Date/Time') {
        dateColumns.push(col);
      } else if (classification === 'Numeric' || classification === 'Currency' || classification === 'Percentage') {
        numericColumns.push(col);
      } else {
        categoricalColumns.push(col);
      }
    }

    const integrityReport = auditDatasetIntegrity(params.rows, params.columnNames);

    const registered: RegisteredDataset = {
      id,
      name: params.name || params.fileName,
      fileName: params.fileName,
      format: params.format,
      fileSizeFormatted: params.fileSizeFormatted,
      rowCount: params.rowCount,
      columnNames: params.columnNames,
      rows: params.rows,
      uploadTimestamp,
      detectedTypes,
      dateColumns,
      numericColumns,
      categoricalColumns,
      integrityReport,
    };

    this.datasets.set(id, registered);
    this.saveToStorage();
    this.notifySubscribers();
    return registered;
  }

  public removeDataset(id: string): void {
    if (this.datasets.delete(id)) {
      this.saveToStorage();
      this.notifySubscribers();
    }
  }

  public clearAll(): void {
    this.datasets.clear();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    this.notifySubscribers();
  }

  public subscribe(listener: () => void): () => void {
    this.subscribers.add(listener);
    return () => {
      this.subscribers.delete(listener);
    };
  }

  private notifySubscribers(): void {
    for (const listener of this.subscribers) {
      try {
        listener();
      } catch (err) {
        console.error('[DatasetRegistry Subscriber Error]', err);
      }
    }
  }
}
