/**
 * M2 Intelligence AI - Dynamic Multi-Column Filter Engine
 * Allows users to add, configure, and remove multiple filters:
 * Column, Operator (equals, contains, greater/less, empty, between, etc.), and Value.
 */

import React from 'react';
import { Filter, Plus, Trash2, SlidersHorizontal, AlertCircle } from 'lucide-react';
import type { PivotFilter, FilterOperator } from '../../core/visualization/PivotEngine.js';

interface PivotFilterEngineProps {
  availableColumns: string[];
  filters: PivotFilter[];
  onChangeFilters: (filters: PivotFilter[]) => void;
}

const OPERATORS: { label: string; value: FilterOperator }[] = [
  { label: 'equals (=)', value: 'equals' },
  { label: 'not equals (≠)', value: 'not_equals' },
  { label: 'contains', value: 'contains' },
  { label: 'starts with', value: 'starts_with' },
  { label: 'ends with', value: 'ends_with' },
  { label: 'greater than (>)', value: 'greater_than' },
  { label: 'less than (<)', value: 'less_than' },
  { label: 'greater or equal (≥)', value: 'greater_equal' },
  { label: 'less or equal (≤)', value: 'less_equal' },
  { label: 'is empty (null/blank)', value: 'is_empty' },
  { label: 'is not empty', value: 'is_not_empty' },
  { label: 'in (comma separated)', value: 'in' },
  { label: 'not in', value: 'not_in' },
  { label: 'between (min & max)', value: 'between' },
];

export const PivotFilterEngine: React.FC<PivotFilterEngineProps> = ({
  availableColumns,
  filters,
  onChangeFilters,
}) => {
  const handleAddFilter = () => {
    const newFilter: PivotFilter = {
      id: `filter_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      column: availableColumns[0] || '',
      operator: 'contains',
      value: '',
    };
    onChangeFilters([...filters, newFilter]);
  };

  const handleUpdateFilter = (id: string, partial: Partial<PivotFilter>) => {
    onChangeFilters(
      filters.map((f) => (f.id === id ? { ...f, ...partial } : f))
    );
  };

  const handleRemoveFilter = (id: string) => {
    onChangeFilters(filters.filter((f) => f.id !== id));
  };

  const handleClearFilters = () => {
    onChangeFilters([]);
  };

  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <Filter className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100">
              Multi-Column Filters ({filters.length})
            </span>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              Apply conditional rules evaluated using strict AND logic against real records
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {filters.length > 0 && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition cursor-pointer"
            >
              Clear Filters
            </button>
          )}
          <button
            type="button"
            onClick={handleAddFilter}
            disabled={availableColumns.length === 0}
            className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/50 dark:border-amber-700 text-amber-900 dark:text-amber-300 hover:bg-amber-500/25 dark:hover:bg-amber-900/50 text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Filter</span>
          </button>
        </div>
      </div>

      {/* Filters List */}
      {filters.length === 0 ? (
        <div className="p-2.5 rounded-xl bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-stone-600 dark:text-stone-400 text-xs flex items-center justify-between">
          <span>No column filters active. All records in date range are included.</span>
          <button
            type="button"
            onClick={handleAddFilter}
            className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
          >
            + Add Filter Rule
          </button>
        </div>
      ) : (
        <div className="space-y-2 pt-1">
          {filters.map((filter, index) => {
            const isBetween = filter.operator === 'between';
            const isNoValueRequired = filter.operator === 'is_empty' || filter.operator === 'is_not_empty';

            return (
              <div
                key={filter.id}
                className="p-2.5 rounded-xl bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs"
              >
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-400 shrink-0 w-6">
                  #{index + 1}
                </span>

                {/* Column Selector */}
                <select
                  value={filter.column}
                  onChange={(e) => handleUpdateFilter(filter.id, { column: e.target.value })}
                  className="w-full sm:w-44 bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 rounded-lg px-2.5 py-1.5 text-stone-900 dark:text-stone-100 font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  {availableColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>

                {/* Operator Selector */}
                <select
                  value={filter.operator}
                  onChange={(e) =>
                    handleUpdateFilter(filter.id, { operator: e.target.value as FilterOperator })
                  }
                  className="w-full sm:w-44 bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 rounded-lg px-2.5 py-1.5 text-stone-900 dark:text-stone-100 font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  {OPERATORS.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>

                {/* Value Input(s) */}
                {!isNoValueRequired && (
                  <div className="flex-1 flex items-center space-x-1.5">
                    <input
                      type="text"
                      placeholder={isBetween ? 'Min value' : 'Filter value...'}
                      value={filter.value}
                      onChange={(e) => handleUpdateFilter(filter.id, { value: e.target.value })}
                      className="w-full bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 rounded-lg px-2.5 py-1.5 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />

                    {isBetween && (
                      <>
                        <span className="text-stone-600 dark:text-stone-400 text-xs">to</span>
                        <input
                          type="text"
                          placeholder="Max value"
                          value={filter.secondValue || ''}
                          onChange={(e) =>
                            handleUpdateFilter(filter.id, { secondValue: e.target.value })
                          }
                          className="w-full bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 rounded-lg px-2.5 py-1.5 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </>
                    )}
                  </div>
                )}

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => handleRemoveFilter(filter.id)}
                  className="p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-stone-300/75 dark:hover:bg-stone-800 transition cursor-pointer shrink-0"
                  title="Remove filter rule"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
