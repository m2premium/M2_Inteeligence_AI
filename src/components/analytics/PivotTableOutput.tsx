/**
 * M2 Intelligence AI - Real Interactive Pivot Table Output
 * Full interactive pivot grid featuring:
 * - Sticky headers & columns
 * - Horizontal & vertical scrolling
 * - Sortable columns (ascending, descending)
 * - Row totals, column totals, and grand totals
 * - Record count badges per dimension
 * - Formatted numbers with clean empty/null handling
 */

import React, { useState, useMemo } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Table as TableIcon,
  Download,
  Info,
  ChevronRight,
} from 'lucide-react';
import type {
  PivotMatrixResult,
  AggregationType,
} from '../../core/visualization/PivotEngine.js';

interface PivotTableOutputProps {
  matrix: PivotMatrixResult;
  rowDimension: string;
  colDimension?: string;
  valueMetric: string;
  aggregation: AggregationType;
  onSelectRowValue?: (rowVal: string) => void;
}

export const PivotTableOutput: React.FC<PivotTableOutputProps> = ({
  matrix,
  rowDimension,
  colDimension,
  valueMetric,
  aggregation,
  onSelectRowValue,
}) => {
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Sorted row keys based on user clicking column headers or row header
  const sortedRowKeys = useMemo(() => {
    if (!sortCol) return matrix.rowKeys;

    return [...matrix.rowKeys].sort((a, b) => {
      let valA: number | null = null;
      let valB: number | null = null;

      if (sortCol === '__row_dimension__') {
        return sortDir === 'asc'
          ? a.localeCompare(b, undefined, { numeric: true })
          : b.localeCompare(a, undefined, { numeric: true });
      } else if (sortCol === '__records__') {
        valA = matrix.rowCounts[a] || 0;
        valB = matrix.rowCounts[b] || 0;
      } else if (sortCol === '__row_total__') {
        valA = matrix.rowTotals[a]?.value ?? null;
        valB = matrix.rowTotals[b]?.value ?? null;
      } else {
        valA = matrix.cells[a]?.[sortCol]?.value ?? null;
        valB = matrix.cells[b]?.[sortCol]?.value ?? null;
      }

      if (valA === null && valB === null) return 0;
      if (valA === null) return 1;
      if (valB === null) return -1;

      return sortDir === 'asc' ? valA - valB : valB - valA;
    });
  }, [matrix, sortCol, sortDir]);

  const handleHeaderSort = (colKey: string) => {
    if (sortCol === colKey) {
      if (sortDir === 'desc') {
        setSortDir('asc');
      } else {
        setSortCol(null);
      }
    } else {
      setSortCol(colKey);
      setSortDir('desc');
    }
  };

  if (matrix.rowKeys.length === 0) {
    return (
      <div className="p-8 text-center bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl">
        <TableIcon className="w-8 h-8 text-stone-500 dark:text-stone-400 mx-auto mb-2" />
        <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
          No Matrix Data Generated
        </h4>
        <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 max-w-sm mx-auto">
          No records match the current filters and date range. Try broadening your filter criteria.
        </p>
      </div>
    );
  }

  const hasSecondaryCol = Boolean(colDimension && colDimension !== 'none');

  return (
    <div className="w-full bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl overflow-hidden shadow-xs flex flex-col">
      {/* Table Context Banner */}
      <div className="p-3.5 bg-stone-300/75 dark:bg-[#111111] border-b border-stone-300 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2">
          <span className="font-bold text-stone-900 dark:text-stone-100">
            Interactive Pivot Matrix
          </span>
          <span className="text-stone-500 dark:text-stone-400">•</span>
          <span className="text-stone-700 dark:text-stone-300">
            Rows: <strong className="text-cyan-700 dark:text-cyan-400">{rowDimension}</strong>
            {hasSecondaryCol && (
              <>
                {' '}• Columns: <strong className="text-indigo-700 dark:text-indigo-400">{colDimension}</strong>
              </>
            )}
            {' '}• Metric: <strong className="text-emerald-700 dark:text-emerald-400">{aggregation}({valueMetric})</strong>
          </span>
        </div>
        <span className="text-[11px] text-stone-600 dark:text-stone-400">
          {matrix.rowKeys.length} rows × {matrix.colKeys.length} cols • Click headers to sort
        </span>
      </div>

      {/* Interactive Grid with Sticky Headers */}
      <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] text-stone-800 dark:text-stone-200 font-bold uppercase tracking-wider sticky top-0 z-20 backdrop-blur-xs">
              {/* Primary Row Dimension Header */}
              <th
                onClick={() => handleHeaderSort('__row_dimension__')}
                className="py-3 px-3.5 sticky left-0 z-30 bg-stone-300 dark:bg-[#111111] cursor-pointer hover:text-cyan-700 dark:hover:text-cyan-400 select-none"
              >
                <div className="flex items-center space-x-1.5">
                  <span>{rowDimension}</span>
                  {sortCol === '__row_dimension__' ? (
                    sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-500" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-500" />
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400" />
                  )}
                </div>
              </th>

              {/* Column Dimension Headers */}
              {matrix.colKeys.map((cKey) => (
                <th
                  key={cKey}
                  onClick={() => handleHeaderSort(cKey)}
                  className="py-3 px-3.5 text-right cursor-pointer hover:text-cyan-700 dark:hover:text-cyan-400 select-none whitespace-nowrap"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>{cKey}</span>
                    {sortCol === cKey ? (
                      sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-500" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-500" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400 opacity-60" />
                    )}
                  </div>
                </th>
              ))}

              {/* Row Total Header (if multiple cols exist) */}
              {hasSecondaryCol && (
                <th
                  onClick={() => handleHeaderSort('__row_total__')}
                  className="py-3 px-3.5 text-right bg-stone-300 dark:bg-[#181818] cursor-pointer hover:text-cyan-700 dark:hover:text-cyan-400 select-none whitespace-nowrap font-extrabold text-stone-900 dark:text-stone-100"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>Row Total</span>
                    {sortCol === '__row_total__' ? (
                      sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-500" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-500" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400 opacity-60" />
                    )}
                  </div>
                </th>
              )}

              {/* Records Count Header */}
              <th
                onClick={() => handleHeaderSort('__records__')}
                className="py-3 px-3.5 text-right cursor-pointer hover:text-cyan-700 dark:hover:text-cyan-400 select-none whitespace-nowrap"
              >
                <div className="flex items-center justify-end space-x-1">
                  <span>Records</span>
                  {sortCol === '__records__' ? (
                    sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-500" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-500" />
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-stone-500 dark:text-stone-400 opacity-60" />
                  )}
                </div>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 font-mono">
            {sortedRowKeys.map((rKey, rowIdx) => {
              const rowTotal = matrix.rowTotals[rKey];
              const recordsCount = matrix.rowCounts[rKey] || 0;

              return (
                <tr
                  key={rKey}
                  className={`hover:bg-stone-300/40 dark:hover:bg-stone-800/40 transition-colors ${
                    rowIdx % 2 === 0 ? 'bg-stone-200 dark:bg-[#141414]' : 'bg-stone-300/35 dark:bg-[#181818]'
                  }`}
                >
                  {/* Sticky Row Key */}
                  <td
                    onClick={() => onSelectRowValue && onSelectRowValue(rKey)}
                    className="py-2.5 px-3.5 font-sans font-medium text-stone-900 dark:text-stone-100 sticky left-0 z-10 bg-inherit border-r border-stone-300/70 dark:border-stone-800 max-w-xs truncate cursor-pointer hover:text-cyan-700 dark:hover:text-cyan-400"
                    title={rKey}
                  >
                    {rKey}
                  </td>

                  {/* Matrix Cells */}
                  {matrix.colKeys.map((cKey) => {
                    const cell = matrix.cells[rKey]?.[cKey];
                    const valStr = cell?.formatted || '—';
                    const isZeroOrBlank = !cell || cell.value === null;

                    return (
                      <td
                        key={cKey}
                        className={`py-2.5 px-3.5 text-right whitespace-nowrap ${
                          isZeroOrBlank
                            ? 'text-stone-500 dark:text-stone-600'
                            : 'text-stone-900 dark:text-stone-100'
                        }`}
                      >
                        {valStr}
                      </td>
                    );
                  })}

                  {/* Row Total */}
                  {hasSecondaryCol && (
                    <td className="py-2.5 px-3.5 text-right font-bold text-stone-900 dark:text-stone-100 bg-stone-300/55 dark:bg-[#181818] whitespace-nowrap">
                      {rowTotal?.formatted || '—'}
                    </td>
                  )}

                  {/* Record Count */}
                  <td className="py-2.5 px-3.5 text-right text-[11px] font-sans text-stone-600 dark:text-stone-400 whitespace-nowrap">
                    <span className="px-1.5 py-0.5 rounded bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-300">
                      {recordsCount.toLocaleString()}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Grand Total Footer */}
          <tfoot>
            <tr className="border-t-2 border-stone-300 dark:border-stone-700 bg-stone-300/75 dark:bg-[#111111] text-stone-900 dark:text-stone-100 font-bold sticky bottom-0 z-20">
              <td className="py-3 px-3.5 font-sans uppercase tracking-wider sticky left-0 z-30 bg-stone-300 dark:bg-[#111111]">
                Grand Total
              </td>

              {matrix.colKeys.map((cKey) => {
                const colTot = matrix.colTotals[cKey];
                return (
                  <td key={cKey} className="py-3 px-3.5 text-right font-mono whitespace-nowrap">
                    {colTot?.formatted || '—'}
                  </td>
                );
              })}

              {hasSecondaryCol && (
                <td className="py-3 px-3.5 text-right font-mono text-cyan-700 dark:text-cyan-400 whitespace-nowrap font-extrabold">
                  {matrix.grandTotal?.formatted || '—'}
                </td>
              )}

              <td className="py-3 px-3.5 text-right font-sans text-xs whitespace-nowrap">
                {matrix.grandTotal?.count.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
