import React, { useState, useMemo } from 'react';
import {
  Table as TableIcon,
  Columns,
  Rows,
  Sigma,
  Download,
  Copy,
  Check,
  Search,
  ArrowUpDown,
  BarChart3,
  Percent,
  TrendingUp,
  Sparkles,
  Layers,
  ChevronDown,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell,
} from 'recharts';
import type { ValidatedDataColumn } from '../../core/contracts/visualization.js';

export type AggregationFunction = 'sum' | 'avg' | 'count' | 'min' | 'max';

interface PivotTableViewProps {
  data: readonly Record<string, unknown>[];
  datasetName: string;
  availableColumns?: readonly ValidatedDataColumn[];
  initialCategory?: string;
  initialMetric?: string;
  onNavigateTab?: (tab: 'dashboard' | 'chart' | 'table' | 'validation') => void;
}

export const PivotTableView: React.FC<PivotTableViewProps> = ({
  data,
  datasetName,
  availableColumns,
  initialCategory,
  initialMetric,
  onNavigateTab,
}) => {
  // 1. Column Identification
  const allKeys = useMemo(() => {
    if (data.length === 0) return [];
    return Object.keys(data[0] || {});
  }, [data]);

  const { categoricalColumns, numericColumns } = useMemo(() => {
    if (availableColumns && availableColumns.length > 0) {
      const cat = availableColumns
        .filter((c) => c.inferredType !== 'number')
        .map((c) => c.name);
      const num = availableColumns
        .filter((c) => c.inferredType === 'number')
        .map((c) => c.name);
      return {
        categoricalColumns: cat.length > 0 ? cat : allKeys,
        numericColumns: num.length > 0 ? num : allKeys,
      };
    }

    // Heuristic inference
    const cat: string[] = [];
    const num: string[] = [];
    allKeys.forEach((key) => {
      const sample = data.slice(0, 10).map((r) => r[key]);
      const isNum = sample.some((v) => typeof v === 'number' && !isNaN(v as number));
      if (isNum) {
        num.push(key);
      } else {
        cat.push(key);
      }
    });

    return {
      categoricalColumns: cat.length > 0 ? cat : allKeys,
      numericColumns: num.length > 0 ? num : allKeys,
    };
  }, [allKeys, availableColumns, data]);

  // 2. Pivot Configuration States
  const [rowDimension, setRowDimension] = useState<string>(() => {
    if (initialCategory && categoricalColumns.includes(initialCategory)) return initialCategory;
    return categoricalColumns[0] || allKeys[0] || '';
  });

  const [colDimension, setColDimension] = useState<string>('none');

  const [valueMetric, setValueMetric] = useState<string>(() => {
    if (initialMetric && numericColumns.includes(initialMetric)) return initialMetric;
    return numericColumns[0] || allKeys[0] || '';
  });

  const [aggFunc, setAggFunc] = useState<AggregationFunction>('sum');
  const [showPercentages, setShowPercentages] = useState<boolean>(false);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [showChart, setShowChart] = useState<boolean>(true);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [sortCol, setSortCol] = useState<string>('total');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Sync if available columns or initial selections change
  React.useEffect(() => {
    setRowDimension((prev) => {
      if (initialCategory && allKeys.includes(initialCategory)) {
        return prev === initialCategory ? prev : initialCategory;
      }
      if (!allKeys.includes(prev) && allKeys.length > 0) {
        const next = categoricalColumns[0] || allKeys[0];
        return prev === next ? prev : next;
      }
      return prev;
    });
  }, [initialCategory, allKeys, categoricalColumns]);

  React.useEffect(() => {
    setValueMetric((prev) => {
      if (initialMetric && allKeys.includes(initialMetric)) {
        return prev === initialMetric ? prev : initialMetric;
      }
      if (!allKeys.includes(prev) && allKeys.length > 0) {
        const next = numericColumns[0] || allKeys[0];
        return prev === next ? prev : next;
      }
      return prev;
    });
  }, [initialMetric, allKeys, numericColumns]);

  // 3. Helper: Aggregator logic
  const aggregateValues = (vals: number[], func: AggregationFunction): number => {
    if (vals.length === 0) return 0;
    if (func === 'count') return vals.length;
    if (func === 'sum') return vals.reduce((a, b) => a + b, 0);
    if (func === 'avg') return vals.reduce((a, b) => a + b, 0) / vals.length;
    if (func === 'min') return Math.min(...vals);
    if (func === 'max') return Math.max(...vals);
    return 0;
  };

  // 4. Compute Pivot Matrix
  const pivotResult = useMemo(() => {
    if (!rowDimension || !valueMetric || data.length === 0) {
      return {
        rowKeys: [],
        colKeys: [],
        matrix: new Map<string, Map<string, number>>(),
        rowTotals: new Map<string, number>(),
        colTotals: new Map<string, number>(),
        grandTotal: 0,
        minValue: 0,
        maxValue: 0,
        rowCount: 0,
      };
    }

    // Extract unique column keys (if colDimension !== 'none')
    const colSet = new Set<string>();
    if (colDimension !== 'none') {
      data.forEach((r) => {
        const val = String(r[colDimension] ?? '(Blank)');
        colSet.add(val);
      });
    }
    const colKeys = Array.from(colSet).sort();

    // Group values by [rowKey][colKey]
    const grouped = new Map<string, Map<string, number[]>>();
    const rowSet = new Set<string>();

    data.forEach((r) => {
      const rowVal = String(r[rowDimension] ?? '(Blank)');
      const colVal = colDimension !== 'none' ? String(r[colDimension] ?? '(Blank)') : '__all__';
      const numVal = Number(r[valueMetric]) || 0;

      rowSet.add(rowVal);

      if (!grouped.has(rowVal)) {
        grouped.set(rowVal, new Map<string, number[]>());
      }
      const rowMap = grouped.get(rowVal)!;
      if (!rowMap.has(colVal)) {
        rowMap.set(colVal, []);
      }
      rowMap.get(colVal)!.push(numVal);
    });

    const rowKeys = Array.from(rowSet);

    // Compute aggregated cells
    const matrix = new Map<string, Map<string, number>>();
    const rowTotals = new Map<string, number>();
    const colTotals = new Map<string, number>();
    let allAggregatedValues: number[] = [];

    rowKeys.forEach((rKey) => {
      const rowMap = grouped.get(rKey)!;
      matrix.set(rKey, new Map<string, number>());
      const allRowNumbers: number[] = [];

      if (colDimension === 'none') {
        const vals = rowMap.get('__all__') || [];
        const agg = aggregateValues(vals, aggFunc);
        matrix.get(rKey)!.set('__all__', agg);
        rowTotals.set(rKey, agg);
        allRowNumbers.push(...vals);
        allAggregatedValues.push(agg);
      } else {
        colKeys.forEach((cKey) => {
          const vals = rowMap.get(cKey) || [];
          const agg = aggregateValues(vals, aggFunc);
          matrix.get(rKey)!.set(cKey, agg);
          allRowNumbers.push(...vals);
          if (vals.length > 0) {
            allAggregatedValues.push(agg);
          }
        });
        // Row total across all records for this row
        const rowTotalAgg = aggregateValues(allRowNumbers, aggFunc);
        rowTotals.set(rKey, rowTotalAgg);
      }
    });

    // Column totals
    if (colDimension !== 'none') {
      colKeys.forEach((cKey) => {
        const colNumbers: number[] = [];
        rowKeys.forEach((rKey) => {
          const vals = grouped.get(rKey)?.get(cKey) || [];
          colNumbers.push(...vals);
        });
        colTotals.set(cKey, aggregateValues(colNumbers, aggFunc));
      });
    }

    // Grand total
    const allDatasetNumbers = data.map((r) => Number(r[valueMetric]) || 0);
    const grandTotal = aggregateValues(allDatasetNumbers, aggFunc);

    const minValue = allAggregatedValues.length > 0 ? Math.min(...allAggregatedValues) : 0;
    const maxValue = allAggregatedValues.length > 0 ? Math.max(...allAggregatedValues) : 1;

    return {
      rowKeys,
      colKeys,
      matrix,
      rowTotals,
      colTotals,
      grandTotal,
      minValue,
      maxValue,
      rowCount: rowKeys.length,
    };
  }, [data, rowDimension, colDimension, valueMetric, aggFunc]);

  // 5. Filtered & Sorted Rows
  const displayedRowKeys = useMemo(() => {
    let list = [...pivotResult.rowKeys];

    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      list = list.filter((key) => key.toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      let valA = 0;
      let valB = 0;

      if (sortCol === 'category') {
        return sortAsc ? a.localeCompare(b) : b.localeCompare(a);
      } else if (sortCol === 'total') {
        valA = pivotResult.rowTotals.get(a) ?? 0;
        valB = pivotResult.rowTotals.get(b) ?? 0;
      } else {
        valA = pivotResult.matrix.get(a)?.get(sortCol) ?? 0;
        valB = pivotResult.matrix.get(b)?.get(sortCol) ?? 0;
      }

      return sortAsc ? valA - valB : valB - valA;
    });

    return list;
  }, [pivotResult, searchFilter, sortCol, sortAsc]);

  // 6. Chart Data Generation
  const chartData = useMemo(() => {
    return displayedRowKeys.slice(0, 15).map((rKey) => {
      const entry: Record<string, unknown> = {
        category: rKey,
      };

      if (colDimension === 'none') {
        entry[valueMetric] = pivotResult.rowTotals.get(rKey) ?? 0;
      } else {
        pivotResult.colKeys.forEach((cKey) => {
          entry[cKey] = pivotResult.matrix.get(rKey)?.get(cKey) ?? 0;
        });
        entry['Total'] = pivotResult.rowTotals.get(rKey) ?? 0;
      }

      return entry;
    });
  }, [displayedRowKeys, colDimension, valueMetric, pivotResult]);

  // 7. Value Formatter
  const formatCell = (val: number | undefined): string => {
    if (val === undefined || isNaN(val)) return '-';
    if (showPercentages && pivotResult.grandTotal > 0) {
      return `${((val / pivotResult.grandTotal) * 100).toFixed(1)}%`;
    }
    if (Math.abs(val) >= 1000000) return `${(val / 1000000).toFixed(2)}M`;
    if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(1)}k`;
    return Number.isInteger(val) ? val.toLocaleString() : val.toFixed(2);
  };

  // Cell heatmap background style
  const getCellStyle = (val: number | undefined): React.CSSProperties => {
    if (!showHeatmap || val === undefined || isNaN(val) || val === 0) return {};
    const range = pivotResult.maxValue - pivotResult.minValue;
    if (range <= 0) return {};
    const intensity = Math.min(1, Math.max(0.05, (val - pivotResult.minValue) / range));
    return {
      backgroundColor: `rgba(6, 182, 212, ${0.08 + intensity * 0.28})`,
    };
  };

  // 8. Sorting Handler
  const handleSort = (colId: string) => {
    if (sortCol === colId) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(colId);
      setSortAsc(false);
    }
  };

  // 9. Export to CSV Handler
  const handleExportCsv = () => {
    const headers = ['Category', ...(colDimension !== 'none' ? pivotResult.colKeys : [valueMetric]), 'Total'];
    const rows = displayedRowKeys.map((rKey) => {
      if (colDimension === 'none') {
        const val = pivotResult.rowTotals.get(rKey) ?? 0;
        return [rKey, val, val];
      } else {
        const rowVals = pivotResult.colKeys.map((cKey) => pivotResult.matrix.get(rKey)?.get(cKey) ?? 0);
        const total = pivotResult.rowTotals.get(rKey) ?? 0;
        return [rKey, ...rowVals, total];
      }
    });

    // Grand total row
    if (colDimension === 'none') {
      rows.push(['Grand Total', pivotResult.grandTotal, pivotResult.grandTotal]);
    } else {
      const colTotalsRow = pivotResult.colKeys.map((cKey) => pivotResult.colTotals.get(cKey) ?? 0);
      rows.push(['Grand Total', ...colTotalsRow, pivotResult.grandTotal]);
    }

    const csvContent = [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${datasetName.replace(/\s+/g, '_')}_pivot_${rowDimension}_${valueMetric}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 10. Copy Table TSV to Clipboard
  const handleCopyTable = async () => {
    const headers = ['Category', ...(colDimension !== 'none' ? pivotResult.colKeys : [valueMetric]), 'Total'];
    const rows = displayedRowKeys.map((rKey) => {
      if (colDimension === 'none') {
        const val = pivotResult.rowTotals.get(rKey) ?? 0;
        return [rKey, val, val];
      } else {
        const rowVals = pivotResult.colKeys.map((cKey) => pivotResult.matrix.get(rKey)?.get(cKey) ?? 0);
        const total = pivotResult.rowTotals.get(rKey) ?? 0;
        return [rKey, ...rowVals, total];
      }
    });
    const tsvContent = [headers.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n');
    await navigator.clipboard.writeText(tsvContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const chartPalette = ['#0891b2', '#059669', '#d97706', '#7c3aed', '#e11d48', '#2563eb', '#4f46e5'];

  return (
    <div className="space-y-4">
      {/* 1. TOP HERO & PIVOT CONTROLLER BANNER */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 mb-4 border-b border-stone-300 dark:border-stone-800">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
              <TableIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  Interactive Pivot Table Analysis
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-600/30 dark:border-cyan-800">
                  Live Matrix
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Cross-tabulate data by selecting your category to group on and the numeric metric to aggregate.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowPercentages((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all active:scale-95 duration-150 flex items-center space-x-1.5 cursor-pointer shadow-xs ${
                showPercentages
                  ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                  : 'bg-stone-300/75 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-300 dark:hover:bg-stone-800'
              }`}
              title="Toggle % of Grand Total"
            >
              <Percent className="w-3.5 h-3.5" />
              <span>{showPercentages ? '% of Total' : 'Values'}</span>
            </button>

            <button
              onClick={() => setShowHeatmap((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all active:scale-95 duration-150 flex items-center space-x-1.5 cursor-pointer shadow-xs ${
                showHeatmap
                  ? 'bg-cyan-500/15 dark:bg-cyan-950/70 border-cyan-500/50 dark:border-cyan-700 text-cyan-900 dark:text-cyan-200'
                  : 'bg-stone-300/75 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-300 dark:hover:bg-stone-800'
              }`}
              title="Toggle Heatmap Color Gradient"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Heatmap</span>
            </button>

            <button
              onClick={() => setShowChart((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all active:scale-95 duration-150 flex items-center space-x-1.5 cursor-pointer shadow-xs ${
                showChart
                  ? 'bg-blue-500/15 dark:bg-blue-950/70 border-blue-500/50 dark:border-blue-700 text-blue-900 dark:text-blue-200'
                  : 'bg-stone-300/75 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-300 dark:hover:bg-stone-800'
              }`}
              title="Toggle Linked Pivot Chart"
            >
              <BarChart3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Chart</span>
            </button>

            <button
              onClick={handleCopyTable}
              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-stone-400/50 dark:border-stone-700 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 transition-all active:scale-95 duration-150 flex items-center space-x-1.5 cursor-pointer shadow-xs"
              title="Copy Pivot Table as TSV for Excel/Sheets"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-stone-200 text-white dark:text-stone-900 transition-all active:scale-95 duration-150 flex items-center space-x-1.5 cursor-pointer shadow-xs"
              title="Export Pivot Table as CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 2. PIVOT FIELD SELECTION WELLS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-stone-300/55 dark:bg-[#181818] p-3.5 rounded-xl border border-stone-400/50 dark:border-stone-700">
          {/* Well 1: Category to Analyse On (Rows) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center space-x-1.5">
              <Rows className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Category to Analyse On (Rows):</span>
            </label>
            <div className="relative">
              <select
                value={rowDimension}
                onChange={(e) => setRowDimension(e.target.value)}
                className="w-full text-xs font-semibold bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg py-2 pl-2.5 pr-8 appearance-none focus:ring-2 focus:ring-cyan-500 focus:outline-none transition cursor-pointer shadow-2xs"
              >
                <optgroup label="Categorical Dimensions">
                  {categoricalColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </optgroup>
                {allKeys.filter((k) => !categoricalColumns.includes(k)).length > 0 && (
                  <optgroup label="All Other Uploaded Columns">
                    {allKeys
                      .filter((k) => !categoricalColumns.includes(k))
                      .map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 absolute right-2.5 top-2.5 pointer-events-none" />
            </div>
            <div className="text-[10px] text-stone-600 dark:text-stone-400">
              Primary grouping dimension
            </div>
          </div>

          {/* Well 2: Secondary Category (Columns / Breakdown) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center space-x-1.5">
              <Columns className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Secondary Category (Columns):</span>
            </label>
            <div className="relative">
              <select
                value={colDimension}
                onChange={(e) => setColDimension(e.target.value)}
                className="w-full text-xs font-semibold bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg py-2 pl-2.5 pr-8 appearance-none focus:ring-2 focus:ring-blue-500 focus:outline-none transition cursor-pointer shadow-2xs"
              >
                <option value="none">(None - Single Breakdown)</option>
                <optgroup label="Categorical Dimensions">
                  {categoricalColumns
                    .filter((c) => c !== rowDimension)
                    .map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                </optgroup>
                {allKeys.filter((k) => !categoricalColumns.includes(k) && k !== rowDimension).length > 0 && (
                  <optgroup label="All Other Uploaded Columns">
                    {allKeys
                      .filter((k) => !categoricalColumns.includes(k) && k !== rowDimension)
                      .map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 absolute right-2.5 top-2.5 pointer-events-none" />
            </div>
            <div className="text-[10px] text-stone-600 dark:text-stone-400">
              Cross-tabulation columns
            </div>
          </div>

          {/* Well 3: Data to Analyse (Value Metric) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center space-x-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Data to Analyse (Metric):</span>
            </label>
            <div className="relative">
              <select
                value={valueMetric}
                onChange={(e) => setValueMetric(e.target.value)}
                className="w-full text-xs font-semibold bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg py-2 pl-2.5 pr-8 appearance-none focus:ring-2 focus:ring-emerald-500 focus:outline-none transition cursor-pointer shadow-2xs"
              >
                <optgroup label="Numeric Metrics">
                  {numericColumns.map((col) => (
                    <option key={col} value={col}>
                      {col.replace(/_/g, ' ')}
                    </option>
                  ))}
                </optgroup>
                {allKeys.filter((k) => !numericColumns.includes(k)).length > 0 && (
                  <optgroup label="Other Data Attributes">
                    {allKeys
                      .filter((k) => !numericColumns.includes(k))
                      .map((col) => (
                        <option key={col} value={col}>
                          {col.replace(/_/g, ' ')}
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 absolute right-2.5 top-2.5 pointer-events-none" />
            </div>
            <div className="text-[10px] text-stone-600 dark:text-stone-400">
              Numeric values to calculate
            </div>
          </div>

          {/* Well 4: Aggregation Function */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center space-x-1.5">
              <Sigma className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Calculation (Aggregation):</span>
            </label>
            <div className="grid grid-cols-5 gap-1">
              {(['sum', 'avg', 'count', 'min', 'max'] as AggregationFunction[]).map((fn) => {
                const isActive = aggFunc === fn;
                return (
                  <button
                    key={fn}
                    type="button"
                    onClick={() => setAggFunc(fn)}
                    className={`py-2 text-[11px] font-bold uppercase rounded-lg border transition-all active:scale-95 duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-stone-900 dark:bg-stone-100 border-stone-900 dark:border-stone-100 text-white dark:text-stone-900 shadow-xs'
                        : 'bg-stone-200 dark:bg-[#141414] border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
                    }`}
                    title={`Calculate ${fn.toUpperCase()}`}
                  >
                    {fn}
                  </button>
                );
              })}
            </div>
            <div className="text-[10px] text-stone-600 dark:text-stone-400">
              Formula: {aggFunc.toUpperCase()}({valueMetric})
            </div>
          </div>
        </div>
      </div>

      {/* 3. PIVOT KPI SUMMARY STATS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-3.5 shadow-xs">
          <div className="text-[11px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            Grand Total ({aggFunc.toUpperCase()})
          </div>
          <div className="text-xl font-bold text-stone-900 dark:text-stone-100 mt-1">
            {formatCell(pivotResult.grandTotal)}
          </div>
          <div className="text-[10px] text-cyan-700 dark:text-cyan-400 mt-0.5">
            Across {pivotResult.rowCount} distinct {rowDimension} categories
          </div>
        </div>

        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-3.5 shadow-xs">
          <div className="text-[11px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            Peak Category
          </div>
          <div className="text-xl font-bold text-stone-900 dark:text-stone-100 mt-1 truncate">
            {formatCell(pivotResult.maxValue)}
          </div>
          <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5 truncate">
            Highest category contribution
          </div>
        </div>

        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-3.5 shadow-xs">
          <div className="text-[11px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            Category Baseline
          </div>
          <div className="text-xl font-bold text-stone-900 dark:text-stone-100 mt-1">
            {formatCell(pivotResult.minValue)}
          </div>
          <div className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">
            Lowest category contribution
          </div>
        </div>

        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-3.5 shadow-xs">
          <div className="text-[11px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            Matrix Dimensions
          </div>
          <div className="text-xl font-bold text-stone-900 dark:text-stone-100 mt-1">
            {pivotResult.rowCount} × {colDimension !== 'none' ? pivotResult.colKeys.length : 1}
          </div>
          <div className="text-[10px] text-purple-700 dark:text-purple-400 mt-0.5">
            {colDimension !== 'none' ? `${pivotResult.colKeys.length} column split` : 'Single category vector'}
          </div>
        </div>
      </div>

      {/* 4. LINKED PIVOT VISUALIZER CHART (OPTIONAL COLLAPSIBLE) */}
      {showChart && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-300 dark:border-stone-800">
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <h3 className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
                Pivot Visualizer: {aggFunc.toUpperCase()} of {valueMetric.replace(/_/g, ' ')} by {rowDimension}
              </h3>
            </div>
            <span className="text-[10px] uppercase font-mono text-stone-600 dark:text-stone-400">
              Top {Math.min(15, displayedRowKeys.length)} Categories
            </span>
          </div>

          <div className="w-full h-[240px] sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78716c" strokeOpacity={0.2} />
                <XAxis dataKey="category" stroke="#78716c" fontSize={11} interval={0} angle={-25} textAnchor="end" />
                <YAxis stroke="#78716c" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141414',
                    color: '#f5f5f4',
                    borderRadius: '8px',
                    border: '1px solid #44403c',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                {colDimension === 'none' ? (
                  <Bar dataKey={valueMetric} name={`${aggFunc.toUpperCase()} (${valueMetric})`} fill="#0891b2" radius={[4, 4, 0, 0]}>
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={chartPalette[index % chartPalette.length]} />
                    ))}
                  </Bar>
                ) : (
                  pivotResult.colKeys.map((cKey, idx) => (
                    <Bar
                      key={cKey}
                      dataKey={cKey}
                      name={cKey}
                      fill={chartPalette[idx % chartPalette.length]}
                      stackId="pivotStack"
                      radius={[idx === pivotResult.colKeys.length - 1 ? 4 : 0, idx === pivotResult.colKeys.length - 1 ? 4 : 0, 0, 0]}
                    />
                  ))
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 5. THE PIVOT TABLE GRID */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
        {/* Table Search & Filter Bar */}
        <div className="p-3 sm:p-4 border-b border-stone-300 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-stone-300/75 dark:bg-[#111111]">
          <div className="flex items-center space-x-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder={`Search ${rowDimension}...`}
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full text-xs bg-stone-200 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 shadow-2xs"
              />
            </div>
            {searchFilter && (
              <button
                onClick={() => setSearchFilter('')}
                className="text-[11px] text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="text-xs text-stone-600 dark:text-stone-400 flex items-center space-x-2">
            <span>
              Showing <strong>{displayedRowKeys.length}</strong> of {pivotResult.rowCount} categories
            </span>
            <span>•</span>
            <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
              Sorted by: {sortCol} ({sortAsc ? 'ASC' : 'DESC'})
            </span>
          </div>
        </div>

        {/* Scrollable Pivot Matrix */}
        <div className="overflow-x-auto max-h-[500px] divide-y divide-stone-300 dark:divide-stone-800">
          <table className="w-full text-left border-collapse text-xs">
            {/* Table Header */}
            <thead className="bg-stone-300/75 dark:bg-[#111111] text-stone-800 dark:text-stone-200 sticky top-0 z-10 shadow-2xs">
              <tr>
                {/* Row Category Header */}
                <th
                  onClick={() => handleSort('category')}
                  className="px-3.5 py-2.5 font-bold uppercase tracking-wider text-[11px] cursor-pointer hover:bg-stone-300 dark:hover:bg-stone-800 transition-colors select-none sticky left-0 bg-stone-300 dark:bg-[#111111] z-20 border-r border-stone-300 dark:border-stone-800 min-w-[160px]"
                >
                  <div className="flex items-center justify-between">
                    <span>{rowDimension}</span>
                    <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400" />
                  </div>
                </th>

                {/* Column Dimension Headers */}
                {colDimension === 'none' ? (
                  <th
                    onClick={() => handleSort('total')}
                    className="px-3.5 py-2.5 font-bold uppercase tracking-wider text-[11px] text-right cursor-pointer hover:bg-stone-300 dark:hover:bg-stone-800 transition-colors select-none min-w-[120px]"
                  >
                    <div className="flex items-center justify-end space-x-1">
                      <span>{aggFunc.toUpperCase()} of {valueMetric}</span>
                      <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400" />
                    </div>
                  </th>
                ) : (
                  pivotResult.colKeys.map((cKey) => (
                    <th
                      key={cKey}
                      onClick={() => handleSort(cKey)}
                      className="px-3.5 py-2.5 font-bold uppercase tracking-wider text-[11px] text-right cursor-pointer hover:bg-stone-300 dark:hover:bg-stone-800 transition-colors select-none min-w-[110px]"
                    >
                      <div className="flex items-center justify-end space-x-1">
                        <span className="truncate max-w-[120px]" title={cKey}>
                          {cKey}
                        </span>
                        <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400" />
                      </div>
                    </th>
                  ))
                )}

                {/* Grand Total Column (if multi-column) */}
                {colDimension !== 'none' && (
                  <th
                    onClick={() => handleSort('total')}
                    className="px-3.5 py-2.5 font-bold uppercase tracking-wider text-[11px] text-right bg-stone-300 dark:bg-[#181818] text-stone-900 dark:text-stone-100 cursor-pointer hover:bg-stone-300/90 dark:hover:bg-stone-800 transition-colors select-none min-w-[120px] border-l border-stone-300 dark:border-stone-800"
                  >
                    <div className="flex items-center justify-end space-x-1">
                      <span>Total</span>
                      <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400" />
                    </div>
                  </th>
                )}
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 bg-stone-200 dark:bg-[#141414]">
              {displayedRowKeys.length === 0 ? (
                <tr>
                  <td
                    colSpan={colDimension === 'none' ? 2 : pivotResult.colKeys.length + 2}
                    className="px-4 py-8 text-center text-stone-600 dark:text-stone-400"
                  >
                    No categories found matching &quot;{searchFilter}&quot;
                  </td>
                </tr>
              ) : (
                displayedRowKeys.map((rKey) => {
                  const rowTotal = pivotResult.rowTotals.get(rKey) ?? 0;
                  const rowPct = pivotResult.grandTotal > 0 ? ((rowTotal / pivotResult.grandTotal) * 100).toFixed(1) : '0';

                  return (
                    <tr
                      key={rKey}
                      className="hover:bg-stone-300/40 dark:hover:bg-stone-800/40 transition-colors group"
                    >
                      {/* Row Label */}
                      <td className="px-3.5 py-2 font-medium text-stone-900 dark:text-stone-100 sticky left-0 bg-stone-200 dark:bg-[#141414] group-hover:bg-stone-300/40 dark:group-hover:bg-stone-800/40 z-1 border-r border-stone-300 dark:border-stone-800">
                        <div className="flex items-center justify-between space-x-2">
                          <span className="font-semibold truncate max-w-[180px]" title={rKey}>
                            {rKey}
                          </span>
                          <span className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                            {rowPct}%
                          </span>
                        </div>
                      </td>

                      {/* Values */}
                      {colDimension === 'none' ? (
                        <td
                          className="px-3.5 py-2 font-mono text-right text-stone-900 dark:text-stone-100 transition-colors"
                          style={getCellStyle(rowTotal)}
                        >
                          <div className="flex items-center justify-end space-x-2">
                            <span>{formatCell(rowTotal)}</span>
                          </div>
                        </td>
                      ) : (
                        pivotResult.colKeys.map((cKey) => {
                          const val = pivotResult.matrix.get(rKey)?.get(cKey);
                          return (
                            <td
                              key={cKey}
                              className="px-3.5 py-2 font-mono text-right text-stone-900 dark:text-stone-100 transition-colors"
                              style={getCellStyle(val)}
                            >
                              <span>{formatCell(val)}</span>
                            </td>
                          );
                        })
                      )}

                      {/* Row Total (for multi-column) */}
                      {colDimension !== 'none' && (
                        <td className="px-3.5 py-2 font-mono font-bold text-right text-stone-900 dark:text-stone-100 bg-stone-300/55 dark:bg-[#181818] border-l border-stone-300 dark:border-stone-800">
                          {formatCell(rowTotal)}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Grand Total Footer */}
            <tfoot className="bg-stone-300 dark:bg-[#111111] border-t-2 border-stone-300 dark:border-stone-700 font-bold text-stone-900 dark:text-stone-100 sticky bottom-0 z-10 shadow-lg">
              <tr>
                <td className="px-3.5 py-2.5 uppercase tracking-wider text-[11px] sticky left-0 bg-stone-300 dark:bg-[#111111] z-20 border-r border-stone-300 dark:border-stone-800">
                  Grand Total
                </td>

                {colDimension === 'none' ? (
                  <td className="px-3.5 py-2.5 font-mono text-right text-cyan-700 dark:text-cyan-400 font-bold">
                    {formatCell(pivotResult.grandTotal)}
                  </td>
                ) : (
                  pivotResult.colKeys.map((cKey) => {
                    const colTotal = pivotResult.colTotals.get(cKey) ?? 0;
                    return (
                      <td key={cKey} className="px-3.5 py-2.5 font-mono text-right text-stone-900 dark:text-stone-100">
                        {formatCell(colTotal)}
                      </td>
                    );
                  })
                )}

                {colDimension !== 'none' && (
                  <td className="px-3.5 py-2.5 font-mono text-right text-cyan-700 dark:text-cyan-400 font-bold bg-stone-300 dark:bg-[#181818] border-l border-stone-300 dark:border-stone-800">
                    {formatCell(pivotResult.grandTotal)}
                  </td>
                )}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
