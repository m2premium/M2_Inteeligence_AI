/**
 * M2 Intelligence AI - Pivot Heatmap Matrix Viewer
 * Renders an intensity matrix colored according to relative metric magnitudes.
 * Calculated strictly from the real pivot execution cells.
 */

import React, { useMemo } from 'react';
import { Grid, Layers } from 'lucide-react';
import type { PivotMatrixResult } from '../../core/visualization/PivotEngine.js';

interface PivotHeatmapViewerProps {
  matrix: PivotMatrixResult;
  rowDimension: string;
  colDimension?: string;
  valueMetric: string;
}

export const PivotHeatmapViewer: React.FC<PivotHeatmapViewerProps> = ({
  matrix,
  rowDimension,
  colDimension,
  valueMetric,
}) => {
  const { minVal, maxVal } = useMemo(() => {
    let min: number | null = null;
    let max: number | null = null;

    for (const rKey of matrix.rowKeys) {
      for (const cKey of matrix.colKeys) {
        const v = matrix.cells[rKey]?.[cKey]?.value;
        if (v !== null && v !== undefined && !isNaN(v)) {
          if (min === null || v < min) min = v;
          if (max === null || v > max) max = v;
        }
      }
    }

    return { minVal: min ?? 0, maxVal: max ?? 1 };
  }, [matrix]);

  const getColorIntensity = (val: number | null): string => {
    if (val === null || val === undefined) return 'bg-stone-300/55 dark:bg-[#181818] text-stone-500';
    if (maxVal === minVal) return 'bg-cyan-500/30 text-stone-900 dark:text-stone-100';

    const ratio = Math.max(0, Math.min(1, (val - minVal) / (maxVal - minVal)));

    if (ratio < 0.2) return 'bg-cyan-500/15 dark:bg-cyan-950/50 text-stone-900 dark:text-stone-200';
    if (ratio < 0.4) return 'bg-cyan-500/25 dark:bg-cyan-900/60 text-stone-900 dark:text-stone-100';
    if (ratio < 0.6) return 'bg-cyan-500/45 dark:bg-cyan-800/80 text-stone-900 dark:text-stone-100 font-semibold';
    if (ratio < 0.8) return 'bg-cyan-600 dark:bg-cyan-600 text-white font-bold';
    return 'bg-cyan-700 dark:bg-cyan-500 text-white font-extrabold';
  };

  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-4 shadow-xs space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-stone-300 dark:border-stone-800">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <Grid className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
              Pivot Density Heatmap
            </h3>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              Metric intensity gradient across {rowDimension} {colDimension ? `and ${colDimension}` : ''}
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center space-x-2 text-[10px] text-stone-600 dark:text-stone-400">
          <span>Min ({minVal.toLocaleString()})</span>
          <div className="flex h-3 w-28 rounded overflow-hidden border border-stone-400/50 dark:border-stone-700">
            <div className="flex-1 bg-cyan-500/20 dark:bg-cyan-950" />
            <div className="flex-1 bg-cyan-500/45 dark:bg-cyan-800" />
            <div className="flex-1 bg-cyan-600 dark:bg-cyan-600" />
            <div className="flex-1 bg-cyan-700 dark:bg-cyan-400" />
          </div>
          <span>Max ({maxVal.toLocaleString()})</span>
        </div>
      </div>

      {/* Heatmap Matrix Grid */}
      <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
        <table className="w-full text-xs border-collapse font-mono">
          <thead>
            <tr className="sticky top-0 z-10 bg-stone-300/75 dark:bg-[#111111] border-b border-stone-300 dark:border-stone-800 font-sans font-bold text-stone-800 dark:text-stone-200">
              <th className="py-2.5 px-3 text-left sticky left-0 z-20 bg-stone-300 dark:bg-[#111111]">
                {rowDimension}
              </th>
              {matrix.colKeys.map((cKey) => (
                <th key={cKey} className="py-2.5 px-3 text-center whitespace-nowrap">
                  {cKey}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
            {matrix.rowKeys.map((rKey) => (
              <tr key={rKey}>
                <td className="py-2 px-3 text-left font-sans font-medium text-stone-900 dark:text-stone-100 sticky left-0 z-10 bg-stone-200 dark:bg-[#141414] border-r border-stone-300 dark:border-stone-800 whitespace-nowrap">
                  {rKey}
                </td>
                {matrix.colKeys.map((cKey) => {
                  const cell = matrix.cells[rKey]?.[cKey];
                  const intensityClass = getColorIntensity(cell?.value ?? null);
                  return (
                    <td
                      key={cKey}
                      className={`py-2 px-3 text-center transition-all ${intensityClass}`}
                      title={`${rKey} / ${cKey}: ${cell?.formatted || '—'}`}
                    >
                      {cell?.formatted || '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
