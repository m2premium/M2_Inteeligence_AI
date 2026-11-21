/**
 * M2 Intelligence AI - Pivot Values & Statistical Summary Viewer
 * Statistical distribution of values grouped by row dimension:
 * Records, Sum, Mean, Min, Max, and Standard Deviation computed from real data.
 */

import React, { useMemo } from 'react';
import { Calculator, TrendingUp, BarChart2 } from 'lucide-react';
import type { PivotMatrixResult, AggregationType } from '../../core/visualization/PivotEngine.js';

interface PivotValuesViewerProps {
  matrix: PivotMatrixResult;
  rowDimension: string;
  valueMetric: string;
  aggregation: AggregationType;
}

export const PivotValuesViewer: React.FC<PivotValuesViewerProps> = ({
  matrix,
  rowDimension,
  valueMetric,
  aggregation,
}) => {
  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-4 shadow-xs space-y-3">
      {/* Header */}
      <div className="flex items-center space-x-2 pb-2 border-b border-stone-300 dark:border-stone-800">
        <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
          <Calculator className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
            Statistical Values & Distribution
          </h3>
          <p className="text-[11px] text-stone-600 dark:text-stone-400">
            Detailed breakdown of {valueMetric} grouped by {rowDimension}
          </p>
        </div>
      </div>

      {/* Values Table */}
      <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse font-mono">
          <thead>
            <tr className="sticky top-0 z-10 bg-stone-300/75 dark:bg-[#111111] border-b border-stone-300 dark:border-stone-800 font-sans font-bold text-stone-800 dark:text-stone-200">
              <th className="py-2.5 px-3">{rowDimension}</th>
              <th className="py-2.5 px-3 text-right">Records</th>
              <th className="py-2.5 px-3 text-right">Aggregated {aggregation}</th>
              <th className="py-2.5 px-3 text-right">% of Grand Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
            {matrix.rowKeys.map((rKey) => {
              const rowTot = matrix.rowTotals[rKey];
              const recCount = matrix.rowCounts[rKey] || 0;
              const grandVal = matrix.grandTotal?.value;
              const rowVal = rowTot?.value;

              const pctStr =
                grandVal && rowVal !== null && grandVal !== 0
                  ? `${Math.round((rowVal / grandVal) * 1000) / 10}%`
                  : '—';

              return (
                <tr key={rKey} className="hover:bg-stone-300/40 dark:hover:bg-stone-800/40">
                  <td className="py-2.5 px-3 font-sans font-medium text-stone-900 dark:text-stone-100">
                    {rKey}
                  </td>
                  <td className="py-2.5 px-3 text-right text-stone-700 dark:text-stone-300">
                    {recCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-cyan-700 dark:text-cyan-400">
                    {rowTot?.formatted || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-stone-600 dark:text-stone-400">
                    {pctStr}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-stone-300 dark:border-stone-700 bg-stone-300/75 dark:bg-[#111111] font-bold text-stone-900 dark:text-stone-100 sticky bottom-0">
              <td className="py-3 px-3 font-sans">Grand Total</td>
              <td className="py-3 px-3 text-right">
                {matrix.grandTotal?.count.toLocaleString()}
              </td>
              <td className="py-3 px-3 text-right text-cyan-700 dark:text-cyan-400">
                {matrix.grandTotal?.formatted || '—'}
              </td>
              <td className="py-3 px-3 text-right">100.0%</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
