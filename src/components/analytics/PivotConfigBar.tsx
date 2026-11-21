/**
 * M2 Intelligence AI - Pivot Dimensions & Metric Config Bar
 * Configures Rows dimension, optional Columns dimension, Metric, and Aggregation method.
 * All options dynamically derived from real selected datasets.
 */

import React from 'react';
import {
  Rows,
  Columns,
  Calculator,
  RotateCcw,
  Sparkles,
  Layers,
  GitFork,
  ArrowRight,
} from 'lucide-react';
import type {
  AggregationType,
  MultiDatasetConfig,
} from '../../core/visualization/PivotEngine.js';
import type { RegisteredDataset } from '../../core/registry/DatasetRegistry.js';

interface PivotConfigBarProps {
  availableColumns: string[];
  numericColumns: string[];
  categoricalColumns: string[];
  rowDimension: string;
  onChangeRowDimension: (col: string) => void;
  colDimension: string;
  onChangeColDimension: (col: string) => void;
  valueMetric: string;
  onChangeValueMetric: (col: string) => void;
  aggregation: AggregationType;
  onChangeAggregation: (agg: AggregationType) => void;
  onReset: () => void;
  isRecalculating?: boolean;
  selectedDatasets: RegisteredDataset[];
  multiDatasetConfig: MultiDatasetConfig;
  onChangeMultiDatasetConfig: (config: MultiDatasetConfig) => void;
}

const AGGREGATIONS: { label: string; value: AggregationType }[] = [
  { label: 'SUM', value: 'SUM' },
  { label: 'AVG', value: 'AVG' },
  { label: 'COUNT', value: 'COUNT' },
  { label: 'MIN', value: 'MIN' },
  { label: 'MAX', value: 'MAX' },
  { label: 'DISTINCT', value: 'DISTINCT_COUNT' },
];

export const PivotConfigBar: React.FC<PivotConfigBarProps> = ({
  availableColumns,
  numericColumns,
  categoricalColumns,
  rowDimension,
  onChangeRowDimension,
  colDimension,
  onChangeColDimension,
  valueMetric,
  onChangeValueMetric,
  aggregation,
  onChangeAggregation,
  onReset,
  isRecalculating,
  selectedDatasets,
  multiDatasetConfig,
  onChangeMultiDatasetConfig,
}) => {
  // Find common keys between datasets for joining if multiple datasets are selected
  const commonKeys = React.useMemo(() => {
    if (selectedDatasets.length <= 1) return [];
    const sets = selectedDatasets.map((d) => new Set(d.columnNames));
    return availableColumns.filter((col) => sets.every((s) => s.has(col)));
  }, [selectedDatasets, availableColumns]);

  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3.5">
      {/* Multiple Dataset Mode Selector (if > 1 dataset selected) */}
      {selectedDatasets.length > 1 && (
        <div className="p-3 rounded-xl bg-indigo-500/15 dark:bg-indigo-950/40 border border-indigo-600/30 dark:border-indigo-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center space-x-2">
            <GitFork className="w-4 h-4 text-indigo-700 dark:text-indigo-400 shrink-0" />
            <div>
              <span className="font-bold text-stone-900 dark:text-stone-100">
                Multi-Dataset Strategy ({selectedDatasets.length} datasets active)
              </span>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">
                Choose how to analyze multiple datasets together
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="inline-flex rounded-lg p-0.5 bg-stone-300/75 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700">
              <button
                type="button"
                onClick={() => onChangeMultiDatasetConfig({ ...multiDatasetConfig, mode: 'combined' })}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                  multiDatasetConfig.mode === 'combined'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Combined Union / Join
              </button>
              <button
                type="button"
                onClick={() => onChangeMultiDatasetConfig({ ...multiDatasetConfig, mode: 'compare' })}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                  multiDatasetConfig.mode === 'compare'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Compare Datasets
              </button>
            </div>

            {multiDatasetConfig.mode === 'combined' && commonKeys.length > 0 && (
              <div className="flex items-center space-x-1.5 pl-2 border-l border-indigo-600/30 dark:border-indigo-800">
                <span className="text-[11px] text-stone-600 dark:text-stone-400">Join Key:</span>
                <select
                  value={multiDatasetConfig.joinKey || ''}
                  onChange={(e) =>
                    onChangeMultiDatasetConfig({
                      ...multiDatasetConfig,
                      joinKey: e.target.value || undefined,
                    })
                  }
                  className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg px-2 py-1 text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value="">Union / Append Rows</option>
                  {commonKeys.map((k) => (
                    <option key={k} value={k}>
                      Join on: {k}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Grid: Rows, Columns, Metric, Aggregation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* ROW DIMENSION */}
        <div>
          <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1 flex items-center space-x-1.5">
            <Rows className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>ROWS (Group By)</span>
          </label>
          <select
            value={rowDimension}
            onChange={(e) => onChangeRowDimension(e.target.value)}
            className="w-full text-xs font-medium bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
          >
            {availableColumns.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
          <span className="text-[10px] text-stone-600 dark:text-stone-400 mt-1 block">
            Categorical row grouping
          </span>
        </div>

        {/* COLUMN DIMENSION (Optional secondary grouping) */}
        <div>
          <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1 flex items-center space-x-1.5">
            <Columns className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>COLUMNS (Breakdown)</span>
          </label>
          <select
            value={colDimension}
            onChange={(e) => onChangeColDimension(e.target.value)}
            className="w-full text-xs font-medium bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="none">— None (Single Total Column) —</option>
            {availableColumns
              .filter((c) => c !== rowDimension)
              .map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
          </select>
          <span className="text-[10px] text-stone-600 dark:text-stone-400 mt-1 block">
            Horizontal secondary column header
          </span>
        </div>

        {/* VALUE / METRIC */}
        <div>
          <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1 flex items-center space-x-1.5">
            <Calculator className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>VALUES / METRIC</span>
          </label>
          <select
            value={valueMetric}
            onChange={(e) => onChangeValueMetric(e.target.value)}
            className="w-full text-xs font-medium bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
          >
            {numericColumns.length > 0 && (
              <optgroup label="Numeric & Currency Columns">
                {numericColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="All Columns (for COUNT / DISTINCT)">
              {availableColumns
                .filter((c) => !numericColumns.includes(c))
                .map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
            </optgroup>
          </select>
          <span className="text-[10px] text-stone-600 dark:text-stone-400 mt-1 block">
            Target field to aggregate
          </span>
        </div>

        {/* AGGREGATION METHOD */}
        <div>
          <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1 flex items-center justify-between">
            <span>AGGREGATION</span>
            <span className="text-[10px] text-cyan-700 dark:text-cyan-400 uppercase font-semibold">
              {aggregation}
            </span>
          </label>
          <div className="grid grid-cols-3 gap-1">
            {AGGREGATIONS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => onChangeAggregation(item.value)}
                className={`py-1 px-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer border ${
                  aggregation === item.value
                    ? 'bg-stone-900 dark:bg-stone-100 border-stone-900 dark:border-stone-100 text-white dark:text-stone-900 shadow-xs'
                    : 'bg-stone-300/75 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-stone-600 dark:text-stone-400 mt-1 block">
            Mathematical formula
          </span>
        </div>
      </div>

      {/* Footer controls: Reset */}
      <div className="pt-2 border-t border-stone-300 dark:border-stone-800 flex items-center justify-between">
        <span className="text-[11px] text-stone-600 dark:text-stone-400">
          Real-time recalculation active • Instant analytical matrix projection
        </span>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-stone-300/75 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-300 dark:hover:bg-stone-800 text-xs font-semibold transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Analysis</span>
        </button>
      </div>
    </div>
  );
};
