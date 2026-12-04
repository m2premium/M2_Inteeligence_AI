/**
 * M2 Intelligence AI - Interactive Pivot Table Analysis Workspace
 * Upgrades the Charts & Analysis experience into a real, data-driven Pivot Engine.
 * 100% Real Uploaded Data Only • Zero Mock Records • Zero Synthetic Fallbacks.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Table as TableIcon,
  BarChart3,
  Grid,
  Calculator,
  Calendar,
  Layers,
  UploadCloud,
  FileSpreadsheet,
  Download,
  Eye,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Database,
  SlidersHorizontal,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { DatasetRegistry, type RegisteredDataset } from '../../core/registry/DatasetRegistry.js';
import {
  executePivotAnalysis,
  type PivotConfiguration,
  type PivotExecutionResult,
  type AggregationType,
  type DateFilterConfig,
  type MultiDatasetConfig,
  type PivotFilter,
} from '../../core/visualization/PivotEngine.js';
import { DatasetSelector } from './DatasetSelector.js';
import { DateFilterSection } from './DateFilterSection.js';
import { PivotConfigBar } from './PivotConfigBar.js';
import { PivotFilterEngine } from './PivotFilterEngine.js';
import { PivotSummaryCards } from './PivotSummaryCards.js';
import { PivotTableOutput } from './PivotTableOutput.js';
import { PivotChartViewer } from './PivotChartViewer.js';
import { PivotHeatmapViewer } from './PivotHeatmapViewer.js';
import { PivotValuesViewer } from './PivotValuesViewer.js';
import { RecordsByDateView } from './RecordsByDateView.js';
import { RawRecordsDrawer } from './RawRecordsDrawer.js';
import { PivotExportModal } from './PivotExportModal.js';
import { DatasetUploadModal } from './DatasetUploadModal.js';
import { EngineRegistry } from '../../core/registry/EngineRegistry.js';
import { BackNavigationManager } from '../../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay, useModuleSubTab } from '../../core/navigation/useBackNavigation.js';

type ActiveTab = 'table' | 'chart' | 'heatmap' | 'values' | 'dates';

export const PivotAnalysisWorkspace: React.FC = () => {
  const registry = useMemo(() => DatasetRegistry.getInstance(), []);

  // Datasets state
  const [datasets, setDatasets] = useState<RegisteredDataset[]>(() => registry.getAllDatasets());
  const [selectedDatasetIds, setSelectedDatasetIds] = useState<string[]>(() => {
    const all = registry.getAllDatasets();
    return all.length > 0 ? [all[0].id] : [];
  });

  // Modals & Drawers state
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isRawDrawerOpen, setIsRawDrawerOpen] = useState(false);

  useHistoryOverlay({
    id: 'modal:pivot_upload',
    isOpen: isUploadModalOpen,
    tier: 'modal',
    label: 'Upload Dataset',
    onClose: () => setIsUploadModalOpen(false),
  });

  useHistoryOverlay({
    id: 'modal:pivot_export',
    isOpen: isExportModalOpen,
    tier: 'modal',
    label: 'Export Pivot Analysis',
    onClose: () => setIsExportModalOpen(false),
  });

  useHistoryOverlay({
    id: 'drawer:pivot_raw_records',
    isOpen: isRawDrawerOpen,
    tier: 'drawer',
    label: 'Raw Source Records',
    onClose: () => setIsRawDrawerOpen(false),
  });

  // Active View Tab: Table (primary), Chart, Heatmap, Values, Records by Date
  const [activeTab, setActiveTab] = useModuleSubTab<ActiveTab>('charts', 'table');

  // Multi-Dataset Configuration
  const [multiDatasetConfig, setMultiDatasetConfig] = useState<MultiDatasetConfig>({
    mode: 'combined',
  });

  // Date Filter Configuration
  const [dateFilter, setDateFilter] = useState<DateFilterConfig>({
    column: '',
    mode: 'all',
  });

  // Column Filters Configuration
  const [columnFilters, setColumnFilters] = useState<PivotFilter[]>([]);

  // Pivot Dimensions & Metric
  const [rowDimension, setRowDimension] = useState<string>('');
  const [colDimension, setColDimension] = useState<string>('none');
  const [valueMetric, setValueMetric] = useState<string>('');
  const [aggregation, setAggregation] = useState<AggregationType>('SUM');

  // Pivot engine errors are derived directly from pivot computation below

  // Subscribe to DatasetRegistry updates (e.g. from uploads anywhere in the app)
  useEffect(() => {
    const unsubscribe = registry.subscribe(() => {
      const updated = registry.getAllDatasets();
      setDatasets(updated);
      setSelectedDatasetIds((prev) => {
        // If current selection is empty or invalid, select the first dataset
        const valid = prev.filter((id) => updated.some((d) => d.id === id));
        if (valid.length > 0) return valid;
        return updated.length > 0 ? [updated[0].id] : [];
      });
    });
    return unsubscribe;
  }, [registry]);

  // Selected dataset objects
  const selectedDatasets = useMemo(() => {
    return datasets.filter((d) => selectedDatasetIds.includes(d.id));
  }, [datasets, selectedDatasetIds]);

  // Discover union of all available columns from selected datasets
  const { allAvailableColumns, allDateColumns, allNumericColumns, allCategoricalColumns } = useMemo(() => {
    const colSet = new Set<string>();
    const dateSet = new Set<string>();
    const numSet = new Set<string>();
    const catSet = new Set<string>();

    for (const ds of selectedDatasets) {
      for (const col of ds.columnNames) colSet.add(col);
      for (const col of ds.dateColumns) dateSet.add(col);
      for (const col of ds.numericColumns) numSet.add(col);
      for (const col of ds.categoricalColumns) catSet.add(col);
    }

    return {
      allAvailableColumns: Array.from(colSet),
      allDateColumns: Array.from(dateSet),
      allNumericColumns: Array.from(numSet),
      allCategoricalColumns: Array.from(catSet),
    };
  }, [selectedDatasets]);

  // Initialize or reconcile default dimensions when selected datasets change
  useEffect(() => {
    if (selectedDatasets.length === 0) return;

    // Date column
    if (allDateColumns.length > 0) {
      setDateFilter((prev) => {
        if (prev.column && allDateColumns.includes(prev.column)) return prev;
        return { ...prev, column: allDateColumns[0] };
      });
    } else {
      setDateFilter((prev) => (prev.column === '' ? prev : { ...prev, column: '' }));
    }

    // Row Dimension
    setRowDimension((prev) => {
      if (prev && allAvailableColumns.includes(prev)) return prev;
      const preferred = allCategoricalColumns[0] || allAvailableColumns[0] || '';
      return prev === preferred ? prev : preferred;
    });

    // Value Metric
    setValueMetric((prev) => {
      if (prev && allAvailableColumns.includes(prev)) return prev;
      const preferredNum = allNumericColumns[0] || allAvailableColumns[0] || '';
      return prev === preferredNum ? prev : preferredNum;
    });

    if (allNumericColumns.length === 0) {
      setAggregation((prev) => (prev === 'COUNT' ? prev : 'COUNT'));
    }
  }, [selectedDatasets, allAvailableColumns, allDateColumns, allNumericColumns, allCategoricalColumns]);

  // Execute Pivot Engine over real data (pure computation, zero setState during render)
  const { pivotResult, executionError }: { pivotResult: PivotExecutionResult | null; executionError: string | null } = useMemo(() => {
    if (selectedDatasets.length === 0 || !rowDimension || !valueMetric) {
      return { pivotResult: null, executionError: null };
    }

    try {
      const config: PivotConfiguration = {
        datasetIds: selectedDatasetIds,
        multiDatasetConfig,
        dateFilter: dateFilter.column ? dateFilter : undefined,
        filters: columnFilters,
        rowDimension,
        colDimension: colDimension !== 'none' ? colDimension : undefined,
        valueMetric,
        aggregation,
      };

      const res = executePivotAnalysis(selectedDatasets, config);
      return { pivotResult: res, executionError: null };
    } catch (err) {
      return {
        pivotResult: null,
        executionError: err instanceof Error ? err.message : String(err),
      };
    }
  }, [
    selectedDatasets,
    selectedDatasetIds,
    multiDatasetConfig,
    dateFilter,
    columnFilters,
    rowDimension,
    colDimension,
    valueMetric,
    aggregation,
  ]);

  // Reset analysis configuration
  const handleResetAnalysis = useCallback(() => {
    if (allDateColumns.length > 0) {
      setDateFilter({ column: allDateColumns[0], mode: 'all' });
    } else {
      setDateFilter({ column: '', mode: 'all' });
    }
    setColumnFilters([]);
    if (allCategoricalColumns.length > 0) {
      setRowDimension(allCategoricalColumns[0]);
    } else if (allAvailableColumns.length > 0) {
      setRowDimension(allAvailableColumns[0]);
    }
    setColDimension('none');
    if (allNumericColumns.length > 0) {
      setValueMetric(allNumericColumns[0]);
      setAggregation('SUM');
    } else if (allAvailableColumns.length > 0) {
      setValueMetric(allAvailableColumns[0]);
      setAggregation('COUNT');
    }
    setMultiDatasetConfig({ mode: 'combined' });
  }, [allAvailableColumns, allCategoricalColumns, allNumericColumns, allDateColumns]);

  // When user clicks a date row in "Records by date"
  const handleSelectSpecificDate = (date: string) => {
    setDateFilter({
      ...dateFilter,
      mode: 'specific',
      specificDate: date,
    });
    setActiveTab('table');
  };

  const matchingDateRecordsCount = pivotResult ? pivotResult.summary.dateMatchesCount : 0;

  return (
    <div className="w-full min-h-full flex flex-col space-y-4 p-3 sm:p-5 md:p-6 bg-stone-200/40 dark:bg-[#0c0c0c] text-stone-900 dark:text-stone-100">
      {/* TOP HEADER BAR */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <TableIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2.5">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100">
                Interactive Pivot Table Analysis
              </h1>
              {/* Trust / Provenance Indicator */}
              {datasets.length > 0 ? (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-950/60 border border-emerald-600/30 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>● Real Uploaded Data</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-stone-300/75 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-[11px] font-medium">
                  <span>○ No Dataset Loaded</span>
                </span>
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Interactive multi-dimensional pivot engine operating strictly on verified real uploaded datasets.
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center space-x-2 self-start md:self-auto">
          {pivotResult && (
            <button
              type="button"
              onClick={() => setIsRawDrawerOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-stone-300/75 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>View Source Records</span>
            </button>
          )}

          {pivotResult && (
            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-stone-300/75 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Export Result</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer shadow-xs"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload / Import</span>
          </button>
        </div>
      </div>

      {/* ERROR ALERT (IF ANY) */}
      {executionError && (
        <div className="p-3.5 bg-rose-500/15 dark:bg-rose-950/60 border border-rose-600/30 dark:border-rose-800 rounded-xl flex items-start space-x-2 text-xs text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <div>
            <span className="font-bold">Pivot Execution Error:</span> {executionError}
          </div>
        </div>
      )}

      {/* SECTION 1: PROMINENT DATASETS SELECTOR */}
      <DatasetSelector
        datasets={datasets}
        selectedDatasetIds={selectedDatasetIds}
        onChangeSelected={setSelectedDatasetIds}
        onOpenUploadModal={() => setIsUploadModalOpen(true)}
        onRemoveDataset={(id) => registry.removeDataset(id)}
      />

      {/* IF NO DATASET IS LOADED: SHOW CLEAR EMPTY STATE AS REQUIRED BY RULE 1 */}
      {datasets.length === 0 ? (
        <div className="p-10 sm:p-14 text-center bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl flex flex-col items-center justify-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <UploadCloud className="w-8 h-8" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
            No uploaded dataset available
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-md">
            Upload or import data to begin analysis. M2 Intelligence AI strictly operates on real data — zero synthetic or mock rows are generated.
          </p>
          <div className="pt-2 flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center space-x-2 shadow-xs cursor-pointer transition"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload / Import Dataset</span>
            </button>
          </div>
        </div>
      ) : selectedDatasetIds.length === 0 ? (
        <div className="p-8 text-center bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl">
          <Database className="w-8 h-8 text-stone-500 dark:text-stone-400 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            No Datasets Selected
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
            Please check at least one dataset from the "Datasets to Analyze" selector above.
          </p>
        </div>
      ) : (
        <>
          {/* SECTION 2: DEDICATED DATE & TIME FILTER */}
          <DateFilterSection
            selectedDatasets={selectedDatasets}
            detectedDateColumns={allDateColumns}
            dateFilter={dateFilter}
            onChangeDateFilter={setDateFilter}
            matchingRecordCount={matchingDateRecordsCount}
          />

          {/* SECTION 3: MULTI-COLUMN FILTER ENGINE */}
          <PivotFilterEngine
            availableColumns={allAvailableColumns}
            filters={columnFilters}
            onChangeFilters={setColumnFilters}
          />

          {/* SECTION 4: DIMENSIONS & METRIC CONFIG BAR */}
          <PivotConfigBar
            availableColumns={allAvailableColumns}
            numericColumns={allNumericColumns}
            categoricalColumns={allCategoricalColumns}
            rowDimension={rowDimension}
            onChangeRowDimension={setRowDimension}
            colDimension={colDimension}
            onChangeColDimension={setColDimension}
            valueMetric={valueMetric}
            onChangeValueMetric={setValueMetric}
            aggregation={aggregation}
            onChangeAggregation={setAggregation}
            onReset={handleResetAnalysis}
            selectedDatasets={selectedDatasets}
            multiDatasetConfig={multiDatasetConfig}
            onChangeMultiDatasetConfig={setMultiDatasetConfig}
          />

          {/* SECTION 5: REAL-TIME SUMMARY CARDS */}
          {pivotResult && (
            <PivotSummaryCards
              summary={pivotResult.summary}
              metricName={valueMetric}
              aggregation={aggregation}
            />
          )}

          {/* SECTION 6: WORKSPACE OUTPUT VIEW TABS ([Table] [Chart] [Heatmap] [Values] + [Records by date]) */}
          <div className="space-y-3">
            {/* View Navigation Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-300/75 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => setActiveTab('table')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeTab === 'table'
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-xs'
                      : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-300/70 dark:hover:bg-stone-800/70'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span>Table Matrix (Primary)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('chart')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeTab === 'chart'
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-xs'
                      : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-300/70 dark:hover:bg-stone-800/70'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Chart Projection</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('heatmap')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeTab === 'heatmap'
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-xs'
                      : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-300/70 dark:hover:bg-stone-800/70'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Heatmap</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('values')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeTab === 'values'
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-xs'
                      : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-300/70 dark:hover:bg-stone-800/70'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Values & Stats</span>
                </button>

                {allDateColumns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('dates')}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      activeTab === 'dates'
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-xs'
                        : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-300/70 dark:hover:bg-stone-800/70'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Records by Date</span>
                  </button>
                )}
              </div>

              {pivotResult && (
                <span className="text-[11px] text-stone-600 dark:text-stone-400 font-medium">
                  {pivotResult.summary.filteredRecordCount.toLocaleString()} real records matching active filters
                </span>
              )}
            </div>

            {/* TAB VIEW 1: INTERACTIVE PIVOT TABLE (PRIMARY) */}
            {activeTab === 'table' && pivotResult && (
              <PivotTableOutput
                matrix={pivotResult.matrix}
                rowDimension={rowDimension}
                colDimension={colDimension}
                valueMetric={valueMetric}
                aggregation={aggregation}
                onSelectRowValue={(rKey) => {
                  // User can click any row dimension to view source records for that dimension
                  setIsRawDrawerOpen(true);
                }}
              />
            )}

            {/* TAB VIEW 2: CHART PROJECTION */}
            {activeTab === 'chart' && pivotResult && (
              <PivotChartViewer
                matrix={pivotResult.matrix}
                rowDimension={rowDimension}
                colDimension={colDimension}
                valueMetric={valueMetric}
                aggregation={aggregation}
              />
            )}

            {/* TAB VIEW 3: HEATMAP */}
            {activeTab === 'heatmap' && pivotResult && (
              <PivotHeatmapViewer
                matrix={pivotResult.matrix}
                rowDimension={rowDimension}
                colDimension={colDimension}
                valueMetric={valueMetric}
              />
            )}

            {/* TAB VIEW 4: VALUES & STATS */}
            {activeTab === 'values' && pivotResult && (
              <PivotValuesViewer
                matrix={pivotResult.matrix}
                rowDimension={rowDimension}
                valueMetric={valueMetric}
                aggregation={aggregation}
              />
            )}

            {/* TAB VIEW 5: RECORDS BY DATE QUICK BREAKDOWN */}
            {activeTab === 'dates' && pivotResult && (
              <RecordsByDateView
                recordsByDate={pivotResult.recordsByDate}
                selectedDate={dateFilter.mode === 'specific' ? dateFilter.specificDate : undefined}
                onSelectDate={handleSelectSpecificDate}
                datasetNames={pivotResult.sourceDatasetNames}
              />
            )}
          </div>
        </>
      )}

      {/* MODAL 1: Upload / Import Dataset Modal */}
      <DatasetUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => BackNavigationManager.getInstance().requestBack('modal:pivot_upload')}
        onDatasetsLoaded={(loaded) => {
          setDatasets(loaded);
          if (loaded.length > 0) {
            setSelectedDatasetIds([loaded[0].id]);
          }
        }}
      />

      {/* MODAL 2: Export Pivot Results Modal */}
      {pivotResult && (
        <PivotExportModal
          isOpen={isExportModalOpen}
          onClose={() => BackNavigationManager.getInstance().requestBack('modal:pivot_export')}
          result={pivotResult}
        />
      )}

      {/* DRAWER 3: View Source Records */}
      {pivotResult && (
        <RawRecordsDrawer
          isOpen={isRawDrawerOpen}
          onClose={() => BackNavigationManager.getInstance().requestBack('drawer:pivot_raw_records')}
          result={pivotResult}
        />
      )}
    </div>
  );
};
