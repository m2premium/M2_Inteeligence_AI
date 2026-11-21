/**
 * M2 Intelligence AI - Date & Time Analysis Filter Section
 * Dedicated date/time filter component with auto-detection of date fields,
 * multiple date modes (All, Specific Date, Date Range, Month, Quarter, Year),
 * and real calculated record count badge matching the date selection.
 */

import React, { useMemo } from 'react';
import { Calendar, Clock, Filter, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { DateFilterConfig, DateFilterMode } from '../../core/visualization/PivotEngine.js';
import type { RegisteredDataset } from '../../core/registry/DatasetRegistry.js';
import { normalizeDateValue } from '../../core/visualization/PivotEngine.js';

interface DateFilterSectionProps {
  selectedDatasets: RegisteredDataset[];
  detectedDateColumns: string[];
  dateFilter: DateFilterConfig;
  onChangeDateFilter: (config: DateFilterConfig) => void;
  matchingRecordCount: number;
}

export const DateFilterSection: React.FC<DateFilterSectionProps> = ({
  selectedDatasets,
  detectedDateColumns,
  dateFilter,
  onChangeDateFilter,
  matchingRecordCount,
}) => {
  // Discover min and max date from the real datasets for the active date column
  const { minDate, maxDate, sampleDates } = useMemo(() => {
    if (!dateFilter.column) return { minDate: '', maxDate: '', sampleDates: [] };

    const datesFound: string[] = [];
    for (const ds of selectedDatasets) {
      for (const row of ds.rows) {
        const val = row[dateFilter.column];
        const norm = normalizeDateValue(val);
        if (norm) datesFound.push(norm);
      }
    }

    if (datesFound.length === 0) return { minDate: '', maxDate: '', sampleDates: [] };

    datesFound.sort();
    const min = datesFound[0];
    const max = datesFound[datesFound.length - 1];
    const uniqueRecent = Array.from(new Set(datesFound)).slice(-5).reverse();

    return { minDate: min, maxDate: max, sampleDates: uniqueRecent };
  }, [selectedDatasets, dateFilter.column]);

  const handleModeChange = (mode: DateFilterMode) => {
    onChangeDateFilter({
      ...dateFilter,
      mode,
      specificDate: dateFilter.specificDate || maxDate || minDate || '',
      startDate: dateFilter.startDate || minDate || '',
      endDate: dateFilter.endDate || maxDate || '',
    });
  };

  const handleColumnChange = (column: string) => {
    onChangeDateFilter({
      ...dateFilter,
      column,
    });
  };

  if (detectedDateColumns.length === 0) {
    return (
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center space-x-2 text-stone-600 dark:text-stone-400">
          <Calendar className="w-4 h-4 text-stone-500 dark:text-stone-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
            Date & Time Analysis
          </span>
        </div>
        <div className="mt-2.5 p-3 rounded-xl bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 flex items-center space-x-2 text-xs text-stone-600 dark:text-stone-400">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
          <span>No date/time field detected in the selected dataset. Pivot analysis will group by non-temporal dimensions.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
      {/* Header & Match Count Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Calendar className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100">
              Date & Time Filter
            </span>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              Filter records by specific date, range, month, quarter, or year
            </p>
          </div>
        </div>

        {/* Real calculated matches pill */}
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/15 dark:bg-emerald-950/60 border border-emerald-600/30 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold shadow-2xs">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            {dateFilter.mode === 'all'
              ? `${matchingRecordCount.toLocaleString()} total records`
              : dateFilter.mode === 'specific' && dateFilter.specificDate
              ? `Records on ${dateFilter.specificDate}: ${matchingRecordCount.toLocaleString()}`
              : `Records in period: ${matchingRecordCount.toLocaleString()}`}
          </span>
        </div>
      </div>

      {/* Control Grid: Date Column & Date Mode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-stone-300 dark:border-stone-800">
        {/* Date Field Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
            Date Field
          </label>
          <select
            value={dateFilter.column}
            onChange={(e) => handleColumnChange(e.target.value)}
            className="w-full text-xs font-medium bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-emerald-500 focus:outline-none cursor-pointer"
          >
            {detectedDateColumns.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>

        {/* Date Mode Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
            Date Mode
          </label>
          <select
            value={dateFilter.mode}
            onChange={(e) => handleModeChange(e.target.value as DateFilterMode)}
            className="w-full text-xs font-medium bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-emerald-500 focus:outline-none cursor-pointer"
          >
            <option value="all">All Dates</option>
            <option value="specific">Specific Date</option>
            <option value="range">Date Range</option>
            <option value="month">Month (YYYY-MM)</option>
            <option value="quarter">Quarter</option>
            <option value="year">Year</option>
          </select>
        </div>

        {/* Dynamic Inputs Based on Mode */}
        {dateFilter.mode === 'specific' && (
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Select Specific Date (YYYY-MM-DD)
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={dateFilter.specificDate || ''}
                min={minDate || undefined}
                max={maxDate || undefined}
                onChange={(e) =>
                  onChangeDateFilter({ ...dateFilter, specificDate: e.target.value })
                }
                className="w-full text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
              {sampleDates.length > 0 && (
                <div className="hidden lg:flex items-center space-x-1 shrink-0">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400">Quick:</span>
                  {sampleDates.slice(0, 2).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onChangeDateFilter({ ...dateFilter, specificDate: d })}
                      className="px-1.5 py-0.5 text-[10px] rounded bg-stone-300/75 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 hover:bg-emerald-500/15 text-stone-700 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-300 font-mono transition cursor-pointer"
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {dateFilter.mode === 'range' && (
          <div className="sm:col-span-2 grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={dateFilter.startDate || ''}
                min={minDate || undefined}
                max={maxDate || undefined}
                onChange={(e) =>
                  onChangeDateFilter({ ...dateFilter, startDate: e.target.value })
                }
                className="w-full text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={dateFilter.endDate || ''}
                min={minDate || undefined}
                max={maxDate || undefined}
                onChange={(e) =>
                  onChangeDateFilter({ ...dateFilter, endDate: e.target.value })
                }
                className="w-full text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {dateFilter.mode === 'month' && (
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Select Month (YYYY-MM)
            </label>
            <input
              type="month"
              value={dateFilter.month || (minDate ? minDate.slice(0, 7) : '')}
              onChange={(e) =>
                onChangeDateFilter({ ...dateFilter, month: e.target.value })
              }
              className="w-full text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {dateFilter.mode === 'quarter' && (
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Select Quarter
            </label>
            <input
              type="text"
              placeholder="e.g. 2026-Q1"
              value={dateFilter.quarter || ''}
              onChange={(e) =>
                onChangeDateFilter({ ...dateFilter, quarter: e.target.value })
              }
              className="w-full text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {dateFilter.mode === 'year' && (
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Select Year
            </label>
            <input
              type="number"
              min="1970"
              max="2099"
              placeholder="e.g. 2026"
              value={dateFilter.year || (minDate ? minDate.slice(0, 4) : '')}
              onChange={(e) =>
                onChangeDateFilter({ ...dateFilter, year: e.target.value })
              }
              className="w-full text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-2.5 py-1.5 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Date Span Summary */}
      {minDate && maxDate && (
        <div className="flex items-center justify-between text-[10px] text-stone-600 dark:text-stone-400 pt-1">
          <span>
            Dataset temporal range: <strong className="text-stone-800 dark:text-stone-200 font-mono">{minDate}</strong> to <strong className="text-stone-800 dark:text-stone-200 font-mono">{maxDate}</strong>
          </span>
          <button
            type="button"
            onClick={() => handleModeChange('all')}
            className="text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
          >
            Reset to All Dates
          </button>
        </div>
      )}
    </div>
  );
};
