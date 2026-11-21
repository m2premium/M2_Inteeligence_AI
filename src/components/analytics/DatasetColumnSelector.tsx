import React from 'react';
import {
  BarChart3,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  Layers,
  CircleDot,
  Activity,
  Sliders,
  Database,
  UploadCloud,
  Check,
  Sparkles,
  Loader2,
  RefreshCw,
  Search,
  Filter,
  Car,
  Tag,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import type { ChartType, ValidatedDataColumn } from '../../core/contracts/visualization.js';

interface DatasetColumnSelectorProps {
  // Datasets
  availableDatasets: { id: string; label: string; count?: number; isUploaded?: boolean }[];
  selectedDatasetId: string;
  onSelectDataset: (id: string) => void;
  onUploadClick?: () => void;

  // Chart Type
  activeChartType: ChartType;
  onChartTypeChange: (type: ChartType) => void;

  // Columns
  availableColumns: readonly (ValidatedDataColumn | { name: string; inferredType: string; sampleValues?: readonly unknown[]; uniqueCount?: number })[];
  selectedXAxis: string;
  selectedMetrics: string[];
  onSelectXAxis: (colName: string) => void;
  onToggleMetric: (colName: string) => void;
  onSelectOnlyMetric: (colName: string) => void;

  // Actual uploaded dataset rows & category value filtering
  datasetRows?: readonly Record<string, unknown>[];
  selectedCategoryValues?: string[];
  onToggleCategoryValue?: (value: string) => void;
  onSelectAllCategoryValues?: () => void;
  onClearCategoryValues?: () => void;

  // Layout mode
  compact?: boolean;
}

export const DatasetColumnSelector: React.FC<DatasetColumnSelectorProps> = ({
  availableDatasets,
  selectedDatasetId,
  onSelectDataset,
  onUploadClick,
  activeChartType,
  onChartTypeChange,
  availableColumns,
  selectedXAxis,
  selectedMetrics,
  onSelectXAxis,
  onToggleMetric,
  onSelectOnlyMetric,
  datasetRows,
  selectedCategoryValues,
  onToggleCategoryValue,
  onSelectAllCategoryValues,
  onClearCategoryValues,
  compact = false,
}) => {
  // Interactive working state when user clicks any button
  const [workingItem, setWorkingItem] = React.useState<{ type: string; id: string } | null>(null);
  const [liveMessage, setLiveMessage] = React.useState<string | null>(null);
  const [columnSearch, setColumnSearch] = React.useState<string>('');
  const [showAllColumns, setShowAllColumns] = React.useState<boolean>(false);
  const [isValuesPanelOpen, setIsValuesPanelOpen] = React.useState<boolean>(false);

  // Clear live message after short timeout
  React.useEffect(() => {
    if (liveMessage) {
      const timer = setTimeout(() => setLiveMessage(null), 1800);
      return () => clearTimeout(timer);
    }
  }, [liveMessage]);

  const handleDatasetClick = (id: string, label: string) => {
    setWorkingItem({ type: 'dataset', id });
    setLiveMessage(`Switching to ${label}...`);
    onSelectDataset(id);
    setTimeout(() => {
      setWorkingItem(null);
      setLiveMessage(`Loaded ${label}`);
    }, 450);
  };

  const handleChartTypeClick = (type: ChartType) => {
    setWorkingItem({ type: 'chart', id: type });
    setLiveMessage(`Switching to ${type.toUpperCase()} chart...`);
    onChartTypeChange(type);
    setTimeout(() => {
      setWorkingItem(null);
      setLiveMessage(`${type.toUpperCase()} chart active`);
    }, 400);
  };

  const handleXAxisClick = (colName: string) => {
    setWorkingItem({ type: 'xaxis', id: colName });
    setLiveMessage(`Grouping by ${colName}...`);
    onSelectXAxis(colName);
    setTimeout(() => {
      setWorkingItem(null);
      setLiveMessage(`Category set to ${colName}`);
    }, 350);
  };

  const handleMetricToggle = (colName: string) => {
    setWorkingItem({ type: 'metric', id: colName });
    onToggleMetric(colName);
    setTimeout(() => {
      setWorkingItem(null);
    }, 350);
  };

  const handleSelectOnly = (colName: string) => {
    setWorkingItem({ type: 'only_metric', id: colName });
    setLiveMessage(`Focusing only on ${colName.replace(/_/g, ' ')}...`);
    onSelectOnlyMetric(colName);
    setTimeout(() => {
      setWorkingItem(null);
      setLiveMessage(`Isolated metric: ${colName.replace(/_/g, ' ')}`);
    }, 350);
  };

  // Separate columns into categorical vs numeric
  const numericCols = React.useMemo(() => {
    return availableColumns.filter(
      (c) => c.inferredType === 'number'
    );
  }, [availableColumns]);

  const categoricalCols = React.useMemo(() => {
    const nonNum = availableColumns.filter(
      (c) => c.inferredType !== 'number'
    );
    return nonNum.length > 0 ? nonNum : availableColumns;
  }, [availableColumns]);

  // All columns that match search query
  const displayedCategoryCols = React.useMemo(() => {
    const pool = showAllColumns ? availableColumns : categoricalCols;
    if (!columnSearch.trim()) return pool;
    const q = columnSearch.toLowerCase();
    return pool.filter((c) => c.name.toLowerCase().includes(q));
  }, [showAllColumns, availableColumns, categoricalCols, columnSearch]);

  // Compute unique values for the currently active category from datasetRows
  const activeCategoryValues = React.useMemo(() => {
    if (!datasetRows || datasetRows.length === 0 || !selectedXAxis) return [];
    const counts = new Map<string, number>();
    datasetRows.forEach((row) => {
      const raw = row[selectedXAxis];
      if (raw !== undefined && raw !== null && raw !== '') {
        const strVal = String(raw);
        counts.set(strVal, (counts.get(strVal) || 0) + 1);
      }
    });
    return Array.from(counts.entries()).map(([value, count]) => ({
      value,
      count,
    }));
  }, [datasetRows, selectedXAxis]);

  const chartOptions: { type: ChartType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { type: 'bar', label: 'Bar', icon: BarChart3 },
    { type: 'line', label: 'Line', icon: LineChartIcon },
    { type: 'area', label: 'Area', icon: Layers },
    { type: 'pie', label: 'Pie', icon: PieChartIcon },
    { type: 'radar', label: 'Radar', icon: Activity },
    { type: 'scatter', label: 'Scatter', icon: CircleDot },
  ];

  return (
    <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3.5 transition-all">
      {/* ROW 1: DATASET TYPE SELECTOR & CHART TYPE BUTTONS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-stone-300 dark:border-stone-800">
        {/* Left: Dataset Type Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1.5 text-xs font-bold text-stone-800 dark:text-stone-200 mr-1">
            <Database className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Dataset:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {availableDatasets.map((ds) => {
              const isSelected = selectedDatasetId === ds.id;
              const isWorking = workingItem?.type === 'dataset' && workingItem?.id === ds.id;
              const isCarData = ds.id.includes('automotive') || ds.label.toLowerCase().includes('car');

              return (
                <button
                  key={ds.id}
                  onClick={() => handleDatasetClick(ds.id, ds.label)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 border active:scale-95 duration-150 ${
                    isWorking
                      ? 'bg-cyan-500/25 dark:bg-cyan-900/90 border-cyan-500 text-cyan-950 dark:text-cyan-100 ring-2 ring-cyan-500 shadow-sm'
                      : isSelected
                      ? 'bg-cyan-500/15 dark:bg-cyan-950/70 border-cyan-500 dark:border-cyan-600 text-cyan-900 dark:text-cyan-200 shadow-xs ring-1 ring-cyan-400/40'
                      : 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-300 dark:hover:bg-stone-800'
                  }`}
                  title={`Analyze dataset: ${ds.label}`}
                >
                  {isWorking ? (
                    <Loader2 className="w-3 h-3 text-cyan-600 dark:text-cyan-400 animate-spin shrink-0" />
                  ) : isSelected ? (
                    <span className="flex items-center space-x-1 shrink-0">
                      <Check className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                    </span>
                  ) : isCarData ? (
                    <Car className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  ) : null}
                  {ds.isUploaded && (
                    <span className="px-1 py-0.2 rounded text-[9px] font-bold uppercase bg-emerald-500/15 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-700">
                      Uploaded
                    </span>
                  )}
                  <span className="truncate max-w-[160px] sm:max-w-[200px]">{ds.label}</span>
                  {ds.count !== undefined && (
                    <span className="text-[10px] opacity-75 font-mono">({ds.count})</span>
                  )}
                  {isWorking && (
                    <span className="text-[10px] uppercase font-bold text-cyan-800 dark:text-cyan-300">
                      Working...
                    </span>
                  )}
                </button>
              );
            })}

            {onUploadClick && (
              <button
                onClick={onUploadClick}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-300/75 hover:bg-stone-300 dark:bg-[#181818] dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 border border-dashed border-stone-400/60 dark:border-stone-700 transition flex items-center space-x-1 cursor-pointer active:scale-95"
                title="Upload custom dataset file (CSV, XLSX, JSON)"
              >
                <UploadCloud className="w-3 h-3 text-stone-600 dark:text-stone-400" />
                <span>+ Upload Data</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Chart Type Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center space-x-1 text-xs font-bold text-stone-800 dark:text-stone-200 mr-1">
            <Sliders className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Chart Type:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-stone-300/55 dark:bg-[#181818] p-1 rounded-xl border border-stone-400/50 dark:border-stone-700">
            {chartOptions.map(({ type, label, icon: Icon }) => {
              const isActive = activeChartType === type;
              const isWorking = workingItem?.type === 'chart' && workingItem?.id === type;

              return (
                <button
                  key={type}
                  onClick={() => handleChartTypeClick(type)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 active:scale-95 duration-150 ${
                    isWorking
                      ? 'bg-cyan-600 text-white shadow-md ring-2 ring-cyan-400'
                      : isActive
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-xs'
                      : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-300/75 dark:hover:bg-stone-800'
                  }`}
                  title={`Switch to ${label} chart`}
                >
                  {isWorking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white shrink-0" />
                  ) : (
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white dark:text-stone-900' : 'text-stone-600 dark:text-stone-400'}`} />
                  )}
                  <span>{label}</span>
                  {isActive && !isWorking && (
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 dark:bg-cyan-600 animate-pulse" />
                  )}
                  {isWorking && (
                    <span className="text-[9px] uppercase tracking-tighter opacity-90">
                      Working...
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ROW 2: COLUMN SELECTION (Dimension / X-Axis & Metric / Y-Axis) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-0.5">
        {/* Dimension / Category Column Card (X-Axis) */}
        <div className="p-3 rounded-xl bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 flex flex-col space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200 flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-500" />
              <span>Category / Group By (X-Axis):</span>
            </span>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setShowAllColumns((prev) => !prev)}
                className="text-[10px] text-cyan-700 dark:text-cyan-400 hover:underline font-semibold cursor-pointer"
              >
                {showAllColumns ? 'Show Categorical Only' : `All Columns (${availableColumns.length})`}
              </button>
              <span className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                Active: <strong className="text-cyan-700 dark:text-cyan-400">{selectedXAxis}</strong>
              </span>
            </div>
          </div>

          {/* Quick Search & Select Dropdown if many columns */}
          {availableColumns.length > 4 && (
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="w-3 h-3 text-stone-500 dark:text-stone-400 absolute left-2.5 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={columnSearch}
                  onChange={(e) => setColumnSearch(e.target.value)}
                  placeholder="Filter uploaded categories / columns (e.g. car)..."
                  className="w-full text-xs pl-7 pr-6 py-1.5 rounded-lg bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-hidden focus:ring-1 focus:ring-cyan-500"
                />
                {columnSearch && (
                  <button
                    onClick={() => setColumnSearch('')}
                    className="absolute right-2 top-2 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="relative">
                <select
                  value={selectedXAxis}
                  onChange={(e) => handleXAxisClick(e.target.value)}
                  className="text-xs font-semibold py-1.5 pl-2 pr-7 rounded-lg bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 appearance-none focus:outline-hidden focus:ring-1 focus:ring-cyan-500 cursor-pointer"
                >
                  <optgroup label="Categorical Dimensions">
                    {categoricalCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                  {numericCols.length > 0 && (
                    <optgroup label="Other Columns / Numeric">
                      {numericCols.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name} ({c.inferredType})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <ChevronDown className="w-3 h-3 text-stone-500 dark:text-stone-400 absolute right-2 top-2.5 pointer-events-none" />
              </div>
            </div>
          )}

          {/* Column Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {displayedCategoryCols.map((col) => {
              const isSelected = selectedXAxis === col.name;
              const isWorking = workingItem?.type === 'xaxis' && workingItem?.id === col.name;
              const isCarCol = col.name.toLowerCase().includes('car') || col.name.toLowerCase().includes('auto') || col.name.toLowerCase().includes('vehicle');

              return (
                <button
                  key={col.name}
                  onClick={() => handleXAxisClick(col.name)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 border active:scale-95 duration-150 ${
                    isWorking
                      ? 'bg-cyan-700 text-white border-cyan-700 ring-2 ring-cyan-400 shadow-sm'
                      : isSelected
                      ? 'bg-cyan-600 text-white border-cyan-600 font-semibold shadow-xs ring-1 ring-cyan-400/40'
                      : isCarCol
                      ? 'bg-cyan-500/15 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-200 border-cyan-500/40 dark:border-cyan-700 hover:border-cyan-500'
                      : 'bg-stone-200 dark:bg-[#141414] text-stone-800 dark:text-stone-300 border-stone-400/50 dark:border-stone-700 hover:border-cyan-500 hover:text-cyan-700 dark:hover:text-cyan-400'
                  }`}
                  title={`Group analysis by ${col.name} (${col.inferredType})`}
                >
                  {isWorking ? (
                    <Loader2 className="w-3 h-3 animate-spin text-white shrink-0" />
                  ) : isSelected ? (
                    <Check className="w-3 h-3 shrink-0" />
                  ) : isCarCol ? (
                    <Car className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  ) : (
                    <Tag className="w-2.5 h-2.5 text-stone-500 dark:text-stone-400 shrink-0" />
                  )}
                  <span>{col.name}</span>
                  {col.inferredType !== 'string' && (
                    <span className="text-[9px] opacity-70 font-mono">[{col.inferredType}]</span>
                  )}
                  {isWorking && <span className="text-[9px] uppercase">Working...</span>}
                </button>
              );
            })}

            {displayedCategoryCols.length === 0 && (
              <span className="text-xs text-stone-600 dark:text-stone-400 italic">No columns match "{columnSearch}"</span>
            )}
          </div>

          {/* Interactive Category Values in Uploaded Data */}
          {activeCategoryValues.length > 0 && (
            <div className="pt-2 border-t border-stone-400/40 dark:border-stone-700">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsValuesPanelOpen((prev) => !prev)}
                  className="flex items-center space-x-1.5 text-[11px] font-semibold text-stone-800 dark:text-stone-200 hover:text-cyan-700 dark:hover:text-cyan-400 cursor-pointer"
                >
                  <Filter className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                  <span>
                    Actual Categories in Uploaded Data ({activeCategoryValues.length} {selectedXAxis} items)
                  </span>
                  {isValuesPanelOpen ? (
                    <ChevronUp className="w-3 h-3 text-stone-500 dark:text-stone-400" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-stone-500 dark:text-stone-400" />
                  )}
                </button>

                {onToggleCategoryValue && isValuesPanelOpen && (
                  <div className="flex items-center space-x-2 text-[10px]">
                    {onSelectAllCategoryValues && (
                      <button
                        type="button"
                        onClick={onSelectAllCategoryValues}
                        className="text-cyan-700 dark:text-cyan-400 hover:underline font-medium cursor-pointer"
                      >
                        Select All
                      </button>
                    )}
                    {onClearCategoryValues && (
                      <button
                        type="button"
                        onClick={onClearCategoryValues}
                        className="text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isValuesPanelOpen && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2 max-h-36 overflow-y-auto pr-1">
                  {activeCategoryValues.map(({ value, count }) => {
                    const isValSelected = !selectedCategoryValues || selectedCategoryValues.includes(value);

                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => onToggleCategoryValue && onToggleCategoryValue(value)}
                        className={`text-[11px] px-2 py-0.5 rounded-md border transition-all cursor-pointer flex items-center space-x-1 active:scale-95 ${
                          isValSelected
                            ? 'bg-cyan-500/15 dark:bg-cyan-950/80 border-cyan-500/50 dark:border-cyan-700 text-cyan-900 dark:text-cyan-200 font-medium'
                            : 'bg-stone-200 dark:bg-[#141414] border-stone-400/50 dark:border-stone-700 text-stone-500 opacity-65'
                        }`}
                        title={`Filter on ${value} (${count} records)`}
                      >
                        {isValSelected && <Check className="w-2.5 h-2.5 text-cyan-600 dark:text-cyan-400" />}
                        <span className="truncate max-w-[140px]">{value}</span>
                        <span className="text-[9px] opacity-75 font-mono">({count})</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Metric / Value Column(s) (Y-Axis) */}
        <div className="p-3 rounded-xl bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200 flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Metric Column(s) to Measure (Y-Axis):</span>
            </span>
            <span className="text-[10px] text-stone-600 dark:text-stone-400">
              {selectedMetrics.length} selected (click to toggle)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {numericCols.map((col) => {
              const isSelected = selectedMetrics.includes(col.name);
              const isWorkingMetric = workingItem?.type === 'metric' && workingItem?.id === col.name;
              const isWorkingOnly = workingItem?.type === 'only_metric' && workingItem?.id === col.name;

              return (
                <div key={col.name} className="inline-flex items-center rounded-lg shadow-2xs">
                  <button
                    onClick={() => handleMetricToggle(col.name)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-l-lg transition-all cursor-pointer flex items-center space-x-1.5 border-y border-l active:scale-95 duration-150 ${
                      isWorkingMetric
                        ? 'bg-emerald-700 text-white border-emerald-700 ring-2 ring-emerald-400'
                        : isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 font-semibold shadow-xs ring-1 ring-emerald-400/40'
                        : 'bg-stone-200 dark:bg-[#141414] text-stone-800 dark:text-stone-300 border-stone-400/50 dark:border-stone-700 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400'
                    }`}
                    title={`Toggle ${col.name} in comparison`}
                  >
                    {isWorkingMetric ? (
                      <Loader2 className="w-3 h-3 animate-spin text-white shrink-0" />
                    ) : isSelected ? (
                      <Check className="w-3 h-3" />
                    ) : null}
                    <span>{col.name.replace(/_/g, ' ')}</span>
                    {isWorkingMetric && <span className="text-[9px] uppercase">Working...</span>}
                  </button>
                  <button
                    onClick={() => handleSelectOnly(col.name)}
                    className={`px-1.5 py-1 text-[10px] uppercase font-bold rounded-r-lg border-y border-r transition-all cursor-pointer active:scale-95 duration-150 ${
                      isWorkingOnly
                        ? 'bg-emerald-800 text-white border-emerald-700 ring-2 ring-emerald-400'
                        : isSelected
                        ? 'bg-emerald-700 text-emerald-100 border-emerald-600 hover:bg-emerald-800'
                        : 'bg-stone-300/75 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 border-stone-400/50 dark:border-stone-700'
                    }`}
                    title={`Analyze ONLY ${col.name}`}
                  >
                    {isWorkingOnly ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : 'Only'}
                  </button>
                </div>
              );
            })}

            {numericCols.length === 0 && (
              <span className="text-xs text-stone-600 dark:text-stone-400 italic">
                No numeric columns detected; all columns evaluated as frequency metrics.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* SUMMARY BADGE & LIVE STATUS INDICATOR */}
      {!compact && (
        <div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-400 px-1 pt-1">
          <div className="flex items-center space-x-2 truncate">
            {liveMessage ? (
              <div className="flex items-center space-x-1.5 text-cyan-700 dark:text-cyan-400 font-semibold animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span className="truncate">{liveMessage}</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5 truncate">
                <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                <span className="truncate">
                  Analyzing metric{selectedMetrics.length > 1 ? 's' : ''}:{' '}
                  <strong className="text-stone-900 dark:text-stone-100 font-mono">
                    {selectedMetrics.join(', ') || 'None'}
                  </strong>{' '}
                  across dimension{' '}
                  <strong className="text-stone-900 dark:text-stone-100 font-mono">
                    {selectedXAxis}
                  </strong>
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center space-x-1 bg-emerald-500/15 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-600/30 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Synced</span>
            </span>
            <span className="text-[10px] font-medium uppercase px-2 py-0.5 rounded-full bg-cyan-500/15 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-600/30 dark:border-cyan-800">
              {activeChartType.toUpperCase()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
