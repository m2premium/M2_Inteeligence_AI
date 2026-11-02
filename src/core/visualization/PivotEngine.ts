/**
 * M2 Intelligence AI - Real Interactive Pivot Analysis Engine
 * Reusable analytical data engine operating strictly on real uploaded data.
 * Zero mock rows, zero synthetic fallbacks.
 */

import type { RegisteredDataset } from '../registry/DatasetRegistry.js';

export type AggregationType = 'SUM' | 'AVG' | 'COUNT' | 'MIN' | 'MAX' | 'DISTINCT_COUNT';

export type FilterOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'starts_with'
  | 'ends_with'
  | 'greater_than'
  | 'less_than'
  | 'greater_equal'
  | 'less_equal'
  | 'is_empty'
  | 'is_not_empty'
  | 'in'
  | 'not_in'
  | 'between';

export interface PivotFilter {
  readonly id: string;
  readonly column: string;
  readonly operator: FilterOperator;
  readonly value: string;
  readonly secondValue?: string; // For 'between'
}

export type DateFilterMode = 'all' | 'specific' | 'range' | 'month' | 'quarter' | 'year';

export interface DateFilterConfig {
  readonly column: string;
  readonly mode: DateFilterMode;
  readonly specificDate?: string; // YYYY-MM-DD
  readonly startDate?: string; // YYYY-MM-DD
  readonly endDate?: string; // YYYY-MM-DD
  readonly month?: string; // YYYY-MM
  readonly quarter?: string; // e.g. "2026-Q1"
  readonly year?: string; // e.g. "2026"
}

export interface MultiDatasetConfig {
  readonly mode: 'combined' | 'compare';
  readonly joinKey?: string;
  readonly joinType?: 'inner' | 'left' | 'right' | 'full';
  readonly datasetDateColumnMap?: Record<string, string>; // Maps datasetId -> dateColumnName
}

export interface PivotConfiguration {
  readonly datasetIds: string[];
  readonly multiDatasetConfig?: MultiDatasetConfig;
  readonly dateFilter?: DateFilterConfig;
  readonly filters: PivotFilter[];
  readonly rowDimension: string;
  readonly colDimension?: string; // Optional secondary breakdown dimension
  readonly valueMetric: string;
  readonly aggregation: AggregationType;
}

export interface PivotCell {
  readonly value: number | null;
  readonly count: number;
  readonly formatted: string;
}

export interface PivotMatrixResult {
  readonly rowKeys: string[];
  readonly colKeys: string[];
  readonly cells: Record<string, Record<string, PivotCell>>;
  readonly rowTotals: Record<string, PivotCell>;
  readonly colTotals: Record<string, PivotCell>;
  readonly grandTotal: PivotCell;
  readonly rowCounts: Record<string, number>;
}

export interface DateRecordCountItem {
  readonly date: string;
  readonly recordCount: number;
  readonly formattedDate: string;
}

export interface PivotSummaryMetrics {
  readonly totalRecordsLoaded: number;
  readonly filteredRecordCount: number;
  readonly selectedDatasetsCount: number;
  readonly dateMatchesCount: number;
  readonly groupsCount: number;
  readonly metricTotal: number | null;
  readonly metricAverage: number | null;
  readonly metricMin: number | null;
  readonly metricMax: number | null;
}

export interface PivotExecutionResult {
  readonly config: PivotConfiguration;
  readonly filteredRows: Record<string, unknown>[];
  readonly matrix: PivotMatrixResult;
  readonly summary: PivotSummaryMetrics;
  readonly recordsByDate: DateRecordCountItem[];
  readonly availableColumns: string[];
  readonly detectedDateColumns: string[];
  readonly detectedNumericColumns: string[];
  readonly detectedCategoricalColumns: string[];
  readonly executionTimestamp: number;
  readonly sourceDatasetNames: string[];
}

/**
 * Normalizes any date value to standard "YYYY-MM-DD"
 */
export function normalizeDateValue(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;

  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    return val.toISOString().slice(0, 10);
  }

  if (typeof val === 'number') {
    // Excel serial number (around 25000 - 60000 for 1970-2060)
    if (val > 20000 && val < 70000) {
      const excelEpoch = new Date(Date.UTC(1899, 11, 30));
      const targetDate = new Date(excelEpoch.getTime() + val * 86400000);
      return targetDate.toISOString().slice(0, 10);
    }
    // Unix timestamp (seconds)
    if (val > 1000000000 && val < 2500000000) {
      return new Date(val * 1000).toISOString().slice(0, 10);
    }
    // Unix timestamp (milliseconds)
    if (val >= 2500000000 && val < 2500000000000) {
      return new Date(val).toISOString().slice(0, 10);
    }
  }

  if (typeof val === 'string') {
    const trimmed = val.trim();
    // YYYY-MM-DD or YYYY/MM/DD
    const isoMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (isoMatch) {
      const y = isoMatch[1];
      const m = isoMatch[2].padStart(2, '0');
      const d = isoMatch[3].padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    // MM/DD/YYYY or M/D/YYYY
    const usMatch = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
    if (usMatch) {
      const m = usMatch[1].padStart(2, '0');
      const d = usMatch[2].padStart(2, '0');
      const y = usMatch[3];
      return `${y}-${m}-${d}`;
    }

    const parsed = Date.parse(trimmed);
    if (!isNaN(parsed)) {
      try {
        return new Date(parsed).toISOString().slice(0, 10);
      } catch {
        return null;
      }
    }
  }

  return null;
}

/**
 * Checks whether a normalized date matches the configured date filter
 */
export function matchesDateFilter(normalizedDate: string | null, filter?: DateFilterConfig): boolean {
  if (!filter || filter.mode === 'all' || !filter.column) return true;
  if (!normalizedDate) return false;

  switch (filter.mode) {
    case 'specific': {
      if (!filter.specificDate) return true;
      return normalizedDate === filter.specificDate.trim();
    }
    case 'range': {
      const start = filter.startDate?.trim();
      const end = filter.endDate?.trim();
      if (start && normalizedDate < start) return false;
      if (end && normalizedDate > end) return false;
      return true;
    }
    case 'month': {
      if (!filter.month) return true;
      return normalizedDate.startsWith(filter.month.trim());
    }
    case 'quarter': {
      if (!filter.quarter) return true;
      // quarter formatted like "2026-Q1"
      const [qYear, qPart] = filter.quarter.split('-Q');
      if (!qYear || !qPart) return true;
      const rowYear = normalizedDate.slice(0, 4);
      const rowMonth = parseInt(normalizedDate.slice(5, 7), 10);
      const rowQuarter = `Q${Math.ceil(rowMonth / 3)}`;
      return rowYear === qYear && rowQuarter === `Q${qPart}`;
    }
    case 'year': {
      if (!filter.year) return true;
      return normalizedDate.startsWith(filter.year.trim());
    }
    default:
      return true;
  }
}

/**
 * Checks whether a row matches a single column filter
 */
export function matchesColumnFilter(row: Record<string, unknown>, filter: PivotFilter): boolean {
  if (!filter.column) return true;
  const rawVal = row[filter.column];
  const strVal = rawVal === null || rawVal === undefined ? '' : String(rawVal).trim();
  const lowerStr = strVal.toLowerCase();
  const filterVal = (filter.value || '').trim();
  const filterValLower = filterVal.toLowerCase();

  const numVal = Number(rawVal);
  const filterNum = Number(filterVal);

  switch (filter.operator) {
    case 'equals':
      return lowerStr === filterValLower;
    case 'not_equals':
      return lowerStr !== filterValLower;
    case 'contains':
      return lowerStr.includes(filterValLower);
    case 'starts_with':
      return lowerStr.startsWith(filterValLower);
    case 'ends_with':
      return lowerStr.endsWith(filterValLower);
    case 'greater_than':
      return !isNaN(numVal) && !isNaN(filterNum) && numVal > filterNum;
    case 'less_than':
      return !isNaN(numVal) && !isNaN(filterNum) && numVal < filterNum;
    case 'greater_equal':
      return !isNaN(numVal) && !isNaN(filterNum) && numVal >= filterNum;
    case 'less_equal':
      return !isNaN(numVal) && !isNaN(filterNum) && numVal <= filterNum;
    case 'is_empty':
      return rawVal === null || rawVal === undefined || strVal === '';
    case 'is_not_empty':
      return rawVal !== null && rawVal !== undefined && strVal !== '';
    case 'in': {
      const list = filterVal.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      return list.includes(lowerStr);
    }
    case 'not_in': {
      const list = filterVal.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      return !list.includes(lowerStr);
    }
    case 'between': {
      const minNum = Number(filter.value);
      const maxNum = Number(filter.secondValue);
      if (isNaN(minNum) || isNaN(maxNum) || isNaN(numVal)) return true;
      return numVal >= minNum && numVal <= maxNum;
    }
    default:
      return true;
  }
}

/**
 * Computes aggregation over a list of numeric or general values
 */
export function computeAggregation(
  values: unknown[],
  aggregation: AggregationType
): { value: number | null; count: number } {
  if (aggregation === 'COUNT') {
    return { value: values.length, count: values.length };
  }

  if (aggregation === 'DISTINCT_COUNT') {
    const distinct = new Set(values.map((v) => String(v))).size;
    return { value: distinct, count: values.length };
  }

  const numericVals = values
    .map((v) => (typeof v === 'number' ? v : Number(String(v).replace(/[$€£¥,]/g, '').trim())))
    .filter((n) => !isNaN(n));

  if (numericVals.length === 0) {
    return { value: null, count: values.length };
  }

  switch (aggregation) {
    case 'SUM': {
      const sum = numericVals.reduce((acc, curr) => acc + curr, 0);
      return { value: Math.round(sum * 1000) / 1000, count: numericVals.length };
    }
    case 'AVG': {
      const sum = numericVals.reduce((acc, curr) => acc + curr, 0);
      const avg = sum / numericVals.length;
      return { value: Math.round(avg * 100) / 100, count: numericVals.length };
    }
    case 'MIN': {
      const min = Math.min(...numericVals);
      return { value: min, count: numericVals.length };
    }
    case 'MAX': {
      const max = Math.max(...numericVals);
      return { value: max, count: numericVals.length };
    }
    default:
      return { value: null, count: values.length };
  }
}

export function formatPivotValue(val: number | null, aggregation: AggregationType): string {
  if (val === null || val === undefined) return '—';
  if (aggregation === 'COUNT' || aggregation === 'DISTINCT_COUNT') {
    return val.toLocaleString();
  }
  if (Math.abs(val) >= 1000) {
    return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return Number.isInteger(val) ? val.toString() : val.toFixed(2);
}

/**
 * Executes full pivot table transformation over registered datasets
 */
export function executePivotAnalysis(
  datasets: RegisteredDataset[],
  config: PivotConfiguration
): PivotExecutionResult {
  const selectedDatasets = datasets.filter((d) => config.datasetIds.includes(d.id));

  if (selectedDatasets.length === 0) {
    throw new Error('No uploaded dataset selected. Select at least one dataset to begin analysis.');
  }

  const multiConfig = config.multiDatasetConfig || { mode: 'combined' };
  let combinedRows: (Record<string, unknown> & { _dataset_origin?: string })[] = [];

  // 1. Ingest rows from selected datasets
  if (multiConfig.mode === 'compare') {
    // Tag each row with its dataset origin for comparison grouping
    for (const ds of selectedDatasets) {
      for (const row of ds.rows) {
        combinedRows.push({ ...row, _dataset_origin: ds.name });
      }
    }
  } else if (selectedDatasets.length > 1 && multiConfig.joinKey) {
    // JOIN operation between datasets
    const base = selectedDatasets[0];
    const joinTarget = selectedDatasets[1];
    const joinKey = multiConfig.joinKey;
    const targetMap = new Map<string, Record<string, unknown>>();

    for (const r of joinTarget.rows) {
      const k = String(r[joinKey] ?? '');
      if (k) targetMap.set(k, r);
    }

    for (const r of base.rows) {
      const k = String(r[joinKey] ?? '');
      const matched = targetMap.get(k);

      if (multiConfig.joinType === 'inner') {
        if (matched) {
          combinedRows.push({ ...r, ...matched, _dataset_origin: `${base.name} + ${joinTarget.name}` });
        }
      } else {
        // Left join by default
        combinedRows.push({
          ...r,
          ...(matched || {}),
          _dataset_origin: `${base.name} + ${joinTarget.name}`,
        });
      }
    }
  } else {
    // Normal combined/union rows
    for (const ds of selectedDatasets) {
      for (const row of ds.rows) {
        combinedRows.push({ ...row, _dataset_origin: ds.name });
      }
    }
  }

  const totalRecordsLoaded = combinedRows.length;

  // Gather all unique column names
  const allColumnsSet = new Set<string>();
  const detectedDateColsSet = new Set<string>();
  const detectedNumColsSet = new Set<string>();
  const detectedCatColsSet = new Set<string>();

  for (const ds of selectedDatasets) {
    for (const col of ds.columnNames) {
      allColumnsSet.add(col);
    }
    for (const col of ds.dateColumns) {
      detectedDateColsSet.add(col);
    }
    for (const col of ds.numericColumns) {
      detectedNumColsSet.add(col);
    }
    for (const col of ds.categoricalColumns) {
      detectedCatColsSet.add(col);
    }
  }

  if (multiConfig.mode === 'compare') {
    allColumnsSet.add('_dataset_origin');
    detectedCatColsSet.add('_dataset_origin');
  }

  const availableColumns = Array.from(allColumnsSet);
  const detectedDateColumns = Array.from(detectedDateColsSet);
  const detectedNumericColumns = Array.from(detectedNumColsSet);
  const detectedCategoricalColumns = Array.from(detectedCatColsSet);

  // 2. Date Filtering & Date-based Record Count Calculation
  const dateCol = config.dateFilter?.column;
  let dateMatchesCount = 0;
  const dateCounterMap = new Map<string, number>();

  const dateFilteredRows: typeof combinedRows = [];

  for (const row of combinedRows) {
    let rowDate: string | null = null;
    if (dateCol && row[dateCol] !== undefined) {
      rowDate = normalizeDateValue(row[dateCol]);
      if (rowDate) {
        dateCounterMap.set(rowDate, (dateCounterMap.get(rowDate) || 0) + 1);
      }
    }

    if (matchesDateFilter(rowDate, config.dateFilter)) {
      dateMatchesCount++;
      dateFilteredRows.push(row);
    }
  }

  // Sorted list of records by date
  const recordsByDate: DateRecordCountItem[] = Array.from(dateCounterMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, count]) => ({
      date,
      recordCount: count,
      formattedDate: date,
    }));

  // 3. Apply general column filters
  const fullyFilteredRows = dateFilteredRows.filter((row) => {
    return config.filters.every((filter) => matchesColumnFilter(row, filter));
  });

  // 4. Grouping and Aggregation Matrix Computation
  const rowDim = config.rowDimension || availableColumns[0] || 'category';
  const colDim = config.colDimension && config.colDimension !== 'none' ? config.colDimension : undefined;
  const valueMetric = config.valueMetric || detectedNumericColumns[0] || availableColumns[0] || 'value';
  const aggregation = config.aggregation || 'SUM';

  // Structure to hold values per rowKey and colKey
  const cellBuckets = new Map<string, Map<string, unknown[]>>();
  const rowTotalBuckets = new Map<string, unknown[]>();
  const colTotalBuckets = new Map<string, unknown[]>();
  const grandTotalBucket: unknown[] = [];
  const rowRecordCounts = new Map<string, number>();

  const rowKeysSet = new Set<string>();
  const colKeysSet = new Set<string>();

  for (const row of fullyFilteredRows) {
    const rawRowVal = row[rowDim];
    const rowKey = rawRowVal === null || rawRowVal === undefined || rawRowVal === '' ? '(Blank)' : String(rawRowVal);

    const colKey = colDim
      ? (row[colDim] === null || row[colDim] === undefined || row[colDim] === '' ? '(Blank)' : String(row[colDim]))
      : 'Total';

    const metricVal = row[valueMetric];

    rowKeysSet.add(rowKey);
    colKeysSet.add(colKey);

    rowRecordCounts.set(rowKey, (rowRecordCounts.get(rowKey) || 0) + 1);

    // Cell bucket
    if (!cellBuckets.has(rowKey)) {
      cellBuckets.set(rowKey, new Map<string, unknown[]>());
    }
    const rowMap = cellBuckets.get(rowKey)!;
    if (!rowMap.has(colKey)) {
      rowMap.set(colKey, []);
    }
    rowMap.get(colKey)!.push(metricVal);

    // Row total bucket
    if (!rowTotalBuckets.has(rowKey)) {
      rowTotalBuckets.set(rowKey, []);
    }
    rowTotalBuckets.get(rowKey)!.push(metricVal);

    // Col total bucket
    if (!colTotalBuckets.has(colKey)) {
      colTotalBuckets.set(colKey, []);
    }
    colTotalBuckets.get(colKey)!.push(metricVal);

    // Grand total bucket
    grandTotalBucket.push(metricVal);
  }

  const sortedRowKeys = Array.from(rowKeysSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const sortedColKeys = Array.from(colKeysSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  // Build matrix result cells
  const cells: Record<string, Record<string, PivotCell>> = {};
  for (const rKey of sortedRowKeys) {
    cells[rKey] = {};
    const rowMap = cellBuckets.get(rKey);
    for (const cKey of sortedColKeys) {
      const vals = rowMap?.get(cKey) || [];
      const agg = computeAggregation(vals, aggregation);
      cells[rKey][cKey] = {
        value: agg.value,
        count: agg.count,
        formatted: formatPivotValue(agg.value, aggregation),
      };
    }
  }

  // Row Totals
  const rowTotals: Record<string, PivotCell> = {};
  for (const rKey of sortedRowKeys) {
    const vals = rowTotalBuckets.get(rKey) || [];
    const agg = computeAggregation(vals, aggregation);
    rowTotals[rKey] = {
      value: agg.value,
      count: agg.count,
      formatted: formatPivotValue(agg.value, aggregation),
    };
  }

  // Col Totals
  const colTotals: Record<string, PivotCell> = {};
  for (const cKey of sortedColKeys) {
    const vals = colTotalBuckets.get(cKey) || [];
    const agg = computeAggregation(vals, aggregation);
    colTotals[cKey] = {
      value: agg.value,
      count: agg.count,
      formatted: formatPivotValue(agg.value, aggregation),
    };
  }

  // Grand Total
  const grandTotalAgg = computeAggregation(grandTotalBucket, aggregation);
  const grandTotal: PivotCell = {
    value: grandTotalAgg.value,
    count: grandTotalAgg.count,
    formatted: formatPivotValue(grandTotalAgg.value, aggregation),
  };

  // Convert row counts to plain object
  const rowCountsObj: Record<string, number> = {};
  for (const [k, v] of rowRecordCounts.entries()) {
    rowCountsObj[k] = v;
  }

  const matrix: PivotMatrixResult = {
    rowKeys: sortedRowKeys,
    colKeys: sortedColKeys,
    cells,
    rowTotals,
    colTotals,
    grandTotal,
    rowCounts: rowCountsObj,
  };

  // Summary Metrics calculations
  const numericMetricsValues = fullyFilteredRows
    .map((r) => Number(r[valueMetric]))
    .filter((n) => !isNaN(n));

  const metricTotal = numericMetricsValues.length > 0
    ? numericMetricsValues.reduce((acc, curr) => acc + curr, 0)
    : null;

  const metricAverage = numericMetricsValues.length > 0
    ? metricTotal! / numericMetricsValues.length
    : null;

  const metricMin = numericMetricsValues.length > 0 ? Math.min(...numericMetricsValues) : null;
  const metricMax = numericMetricsValues.length > 0 ? Math.max(...numericMetricsValues) : null;

  const summary: PivotSummaryMetrics = {
    totalRecordsLoaded,
    filteredRecordCount: fullyFilteredRows.length,
    selectedDatasetsCount: selectedDatasets.length,
    dateMatchesCount: dateMatchesCount,
    groupsCount: sortedRowKeys.length * Math.max(1, sortedColKeys.length),
    metricTotal: metricTotal !== null ? Math.round(metricTotal * 100) / 100 : null,
    metricAverage: metricAverage !== null ? Math.round(metricAverage * 100) / 100 : null,
    metricMin,
    metricMax,
  };

  return {
    config,
    filteredRows: fullyFilteredRows,
    matrix,
    summary,
    recordsByDate,
    availableColumns,
    detectedDateColumns,
    detectedNumericColumns,
    detectedCategoricalColumns,
    executionTimestamp: Date.now(),
    sourceDatasetNames: selectedDatasets.map((d) => d.name),
  };
}
