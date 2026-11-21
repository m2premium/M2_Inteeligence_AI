/**
 * M2 Intelligence AI - Datasets to Analyze Selector
 * Prominent dynamic selector for real uploaded/imported datasets.
 * Supports: Single/Multiple selection, Select All, Clear All, Search,
 * Metadata display (source filename, format, record count, column count, upload timestamp).
 */

import React, { useState, useMemo } from 'react';
import {
  Database,
  Search,
  CheckSquare,
  Square,
  Calendar,
  Layers,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  Trash2,
  UploadCloud,
  FileCode,
  FileText,
} from 'lucide-react';
import type { RegisteredDataset } from '../../core/registry/DatasetRegistry.js';

interface DatasetSelectorProps {
  datasets: RegisteredDataset[];
  selectedDatasetIds: string[];
  onChangeSelected: (ids: string[]) => void;
  onOpenUploadModal: () => void;
  onRemoveDataset?: (id: string) => void;
}

export const DatasetSelector: React.FC<DatasetSelectorProps> = ({
  datasets,
  selectedDatasetIds,
  onChangeSelected,
  onOpenUploadModal,
  onRemoveDataset,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const filteredDatasets = useMemo(() => {
    if (!searchQuery.trim()) return datasets;
    const q = searchQuery.toLowerCase();
    return datasets.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.format.toLowerCase().includes(q) ||
        d.columnNames.some((c) => c.toLowerCase().includes(q))
    );
  }, [datasets, searchQuery]);

  const allSelected = datasets.length > 0 && selectedDatasetIds.length === datasets.length;
  const someSelected = selectedDatasetIds.length > 0 && !allSelected;

  const handleToggleDataset = (id: string) => {
    if (selectedDatasetIds.includes(id)) {
      onChangeSelected(selectedDatasetIds.filter((item) => item !== id));
    } else {
      onChangeSelected([...selectedDatasetIds, id]);
    }
  };

  const handleSelectAll = () => {
    onChangeSelected(datasets.map((d) => d.id));
  };

  const handleClearAll = () => {
    onChangeSelected([]);
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'excel':
        return <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />;
      case 'json':
        return <FileCode className="w-3.5 h-3.5 text-amber-500" />;
      default:
        return <FileText className="w-3.5 h-3.5 text-cyan-500" />;
    }
  };

  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <Database className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
              <span>Datasets to Analyze</span>
              <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-cyan-500/15 dark:bg-cyan-950/60 border border-cyan-600/30 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 font-semibold">
                {selectedDatasetIds.length} of {datasets.length} selected
              </span>
            </span>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              Select real uploaded datasets to include in the pivot calculation
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 dark:bg-cyan-950/60 border border-cyan-600/30 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 hover:bg-cyan-500/25 dark:hover:bg-cyan-900/60 text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload / Import</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-xl bg-stone-300/75 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800 transition cursor-pointer"
            title={isExpanded ? 'Collapse list' : 'Expand list'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Action Row: Search & Selection controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-stone-300 dark:border-stone-800">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-500 dark:text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search datasets, columns, or files..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:ring-1 focus:ring-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <button
            type="button"
            onClick={handleSelectAll}
            disabled={datasets.length === 0 || allSelected}
            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 hover:bg-cyan-500/15 dark:hover:bg-cyan-950/40 disabled:opacity-40 transition cursor-pointer"
          >
            Select All
          </button>
          <span className="text-stone-400 dark:text-stone-700">•</span>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={selectedDatasetIds.length === 0}
            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-300/75 dark:hover:bg-stone-800 disabled:opacity-40 transition cursor-pointer"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Datasets List */}
      {datasets.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-stone-400/60 dark:border-stone-700 text-center space-y-2 bg-stone-300/40 dark:bg-[#181818]">
          <p className="text-xs text-stone-600 dark:text-stone-400">
            No uploaded dataset available. Upload or import data to begin analysis.
          </p>
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload Real Dataset</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {filteredDatasets.map((ds) => {
            const isSelected = selectedDatasetIds.includes(ds.id);
            const uploadDate = new Date(ds.uploadTimestamp).toLocaleDateString();

            return (
              <div
                key={ds.id}
                onClick={() => handleToggleDataset(ds.id)}
                className={`group relative p-2.5 rounded-xl border text-left cursor-pointer transition-all duration-150 ${
                  isSelected
                    ? 'bg-cyan-500/15 dark:bg-cyan-950/40 border-cyan-500/80 shadow-xs ring-1 ring-cyan-400/40'
                    : 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 hover:border-stone-500 dark:hover:border-stone-600'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="flex items-start space-x-2 min-w-0 flex-1">
                    <div className="mt-0.5 shrink-0 text-cyan-600 dark:text-cyan-400">
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 fill-cyan-500/20" />
                      ) : (
                        <Square className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-1.5">
                        {getFormatIcon(ds.format)}
                        <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                          {ds.name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-stone-600 dark:text-stone-400 truncate mt-0.5">
                        {ds.fileName} • {ds.fileSizeFormatted}
                      </p>
                    </div>
                  </div>

                  {onRemoveDataset && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveDataset(ds.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer"
                      title="Remove dataset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Metadata Pills */}
                <div className="mt-2 pt-1.5 border-t border-stone-400/40 dark:border-stone-700/80 flex items-center justify-between text-[10px] text-stone-600 dark:text-stone-400">
                  <span className="font-semibold text-cyan-800 dark:text-cyan-300">
                    {ds.rowCount.toLocaleString()} records
                  </span>
                  <span>{ds.columnNames.length} cols</span>
                  {ds.dateColumns.length > 0 && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      📅 {ds.dateColumns[0]}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
