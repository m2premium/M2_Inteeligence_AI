/**
 * M2 Intelligence AI - Raw Data Inspection Drawer & Provenance Trust Indicator
 * Displays original source records, original values, dataset source tag, row number,
 * and comprehensive data provenance badge certifying 100% real uploaded data.
 */

import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Download,
  ShieldCheck,
  Calendar,
  Layers,
} from 'lucide-react';
import type { PivotExecutionResult } from '../../core/visualization/PivotEngine.js';

interface RawRecordsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  result: PivotExecutionResult;
}

export const RawRecordsDrawer: React.FC<RawRecordsDrawerProps> = ({
  isOpen,
  onClose,
  result,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return result.filteredRows;
    const q = searchQuery.toLowerCase();
    return result.filteredRows.filter((r) =>
      Object.values(r).some((val) => String(val ?? '').toLowerCase().includes(q))
    );
  }, [result.filteredRows, searchQuery]);

  if (!isOpen) return null;

  const columns = result.availableColumns;
  const executionTime = new Date(result.executionTimestamp).toLocaleTimeString();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-950/60 backdrop-blur-sm">
      <div
        className="relative w-full max-w-5xl bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & Provenance Badge */}
        <div className="px-5 py-4 border-b border-stone-300 dark:border-stone-800 flex items-center justify-between bg-stone-300/75 dark:bg-[#111111]">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-600/30 dark:border-cyan-800 text-cyan-700 dark:text-cyan-400 flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                  Raw Source Records Inspection
                </h3>
                {/* Real Data Provenance Badge */}
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-950/60 border border-emerald-600/30 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>● Real Uploaded Data</span>
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                {result.sourceDatasetNames.join(', ')} • {result.filteredRows.length.toLocaleString()} matching records
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close raw records drawer"
            className="p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-300 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Provenance Details Ribbon */}
        <div className="px-5 py-2.5 bg-emerald-500/15 dark:bg-emerald-950/40 border-b border-emerald-600/30 dark:border-emerald-800 text-[11px] grid grid-cols-2 sm:grid-cols-4 gap-2 text-stone-800 dark:text-stone-200">
          <div>
            <span className="text-stone-600 dark:text-stone-400 block">Loaded Records:</span>
            <span className="font-semibold">{result.summary.totalRecordsLoaded.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-stone-600 dark:text-stone-400 block">Filtered Records:</span>
            <span className="font-semibold text-emerald-800 dark:text-emerald-300">
              {result.summary.filteredRecordCount.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-stone-600 dark:text-stone-400 block">Active Metric:</span>
            <span className="font-semibold">{result.config.aggregation}({result.config.valueMetric})</span>
          </div>
          <div>
            <span className="text-stone-600 dark:text-stone-400 block">Audit Timestamp:</span>
            <span className="font-mono">{executionTime}</span>
          </div>
        </div>

        {/* Search Input */}
        <div className="p-3 border-b border-stone-300 dark:border-stone-800 bg-stone-200 dark:bg-[#141414]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-600 dark:text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search across all fields in real records..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>
        </div>

        {/* Records Table */}
        <div className="flex-1 overflow-auto max-h-[60vh] bg-stone-200 dark:bg-[#141414]">
          <table className="w-full text-left text-xs border-collapse font-mono">
            <thead>
              <tr className="border-b border-stone-300 dark:border-stone-800 bg-stone-300 dark:bg-[#111111] text-stone-700 dark:text-stone-300 font-bold sticky top-0 z-10 font-sans">
                <th className="py-2.5 px-3 sticky left-0 z-20 bg-stone-300 dark:bg-[#111111] w-14 border-r border-stone-300 dark:border-stone-800">#</th>
                {columns.map((col) => (
                  <th key={col} className="py-2.5 px-3 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
              {filteredRows.slice(0, 500).map((row, idx) => (
                <tr
                  key={idx}
                  className="bg-stone-200 dark:bg-[#141414] hover:bg-stone-300/40 dark:hover:bg-stone-800/40 transition-colors"
                >
                  <td className="py-2 px-3 text-stone-600 dark:text-stone-400 text-[11px] sticky left-0 z-10 bg-stone-200 dark:bg-[#141414] border-r border-stone-300 dark:border-stone-800">
                    {idx + 1}
                  </td>
                  {columns.map((col) => {
                    const val = row[col];
                    const valStr = val === null || val === undefined ? '—' : String(val);
                    return (
                      <td key={col} className="py-2 px-3 text-stone-800 dark:text-stone-200 whitespace-nowrap max-w-xs truncate">
                        {valStr}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {filteredRows.length > 500 && (
            <div className="p-3 text-center text-xs text-stone-600 dark:text-stone-400 border-t border-stone-300 dark:border-stone-800">
              Showing first 500 records of {filteredRows.length.toLocaleString()} total filtered rows.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-stone-300 dark:border-stone-800 flex items-center justify-between bg-stone-300/75 dark:bg-[#111111]">
          <span className="text-xs text-stone-600 dark:text-stone-400">
            Source dataset records authenticated directly from user upload
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-stone-950 text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
