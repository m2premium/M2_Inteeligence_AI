/**
 * M2 Intelligence AI - Quick Mode: Records by Date
 * Generates a direct date-based result from the real uploaded dataset (Date | Records).
 * Clicking any date filters/focuses the pivot analysis on that specific date.
 */

import React from 'react';
import { Calendar, ArrowRight, CheckCircle2, FileSpreadsheet, Eye } from 'lucide-react';
import type { DateRecordCountItem } from '../../core/visualization/PivotEngine.js';

interface RecordsByDateViewProps {
  recordsByDate: DateRecordCountItem[];
  selectedDate?: string;
  onSelectDate: (date: string) => void;
  datasetNames: string[];
}

export const RecordsByDateView: React.FC<RecordsByDateViewProps> = ({
  recordsByDate,
  selectedDate,
  onSelectDate,
  datasetNames,
}) => {
  if (recordsByDate.length === 0) {
    return (
      <div className="p-8 text-center bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl">
        <Calendar className="w-8 h-8 text-stone-600 dark:text-stone-400 mx-auto mb-2" />
        <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
          No Temporal Records Found
        </h4>
        <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 max-w-sm mx-auto">
          The selected dataset(s) do not contain recognizable date/time values, or the date filter returned zero records.
        </p>
      </div>
    );
  }

  const maxCount = Math.max(...recordsByDate.map((r) => r.recordCount), 1);
  const totalDateRecords = recordsByDate.reduce((acc, r) => acc + r.recordCount, 0);

  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border-b border-stone-300 dark:border-stone-800 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-600/30 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
              Records by Date Breakdown
            </h3>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              Discovered from {datasetNames.join(', ')} • {recordsByDate.length} distinct dates ({totalDateRecords.toLocaleString()} records)
            </p>
          </div>
        </div>

        <span className="text-[11px] text-stone-600 dark:text-stone-400">
          Click any date row to immediately filter the analysis to that date
        </span>
      </div>

      {/* Date Records Table */}
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-stone-300 dark:border-stone-800 bg-stone-300 dark:bg-[#111111] text-stone-700 dark:text-stone-300 font-bold uppercase tracking-wider sticky top-0 z-10">
              <th className="py-2.5 px-3">Date (YYYY-MM-DD)</th>
              <th className="py-2.5 px-3 text-right">Real Record Count</th>
              <th className="py-2.5 px-3">Volume Density</th>
              <th className="py-2.5 px-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
            {recordsByDate.map((item) => {
              const isCurrent = selectedDate === item.date;
              const pct = Math.round((item.recordCount / maxCount) * 100);

              return (
                <tr
                  key={item.date}
                  onClick={() => onSelectDate(item.date)}
                  className={`cursor-pointer transition-colors ${
                    isCurrent
                      ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100 font-semibold'
                      : 'hover:bg-stone-300/40 dark:hover:bg-stone-800/40 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  <td className="py-2.5 px-3 font-mono font-medium flex items-center space-x-2">
                    {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />}
                    <span>{item.date}</span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-cyan-700 dark:text-cyan-400">
                    {item.recordCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 w-48">
                    <div className="w-full bg-stone-300/75 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      <span>Filter date</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
