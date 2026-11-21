import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  FileText,
  Sparkles,
  AlertCircle,
  X,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { parseUploadedFile, type ParsedFileResult } from '../../utils/fileDataParser.js';

interface FileUploadZoneProps {
  onFileParsed: (result: ParsedFileResult, intent: string) => void;
  isLoading?: boolean;
  compact?: boolean;
  initialIntent?: string;
  onCancel?: () => void;
}

export const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  onFileParsed,
  isLoading = false,
  compact = false,
  initialIntent = '',
  onCancel,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [stagedFile, setStagedFile] = useState<ParsedFileResult | null>(null);
  const [userIntent, setUserIntent] = useState(initialIntent);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const quickIntents = [
    'Executive Dashboard & Performance Report',
    'Category Breakdown & Margin Distribution',
    'Historical Trend Analysis Over Time',
    'Key Metric Outliers & Volume Analysis',
  ];

  const handleProcessFile = async (file: File) => {
    setParseError(null);
    setIsParsing(true);
    try {
      const results = await parseUploadedFile(file);
      if (results.length === 0) {
        throw new Error('No valid data rows found in the selected file or archive.');
      }
      const primary = results[0];
      setStagedFile(primary);
      // If user hasn't typed an intent yet, suggest a reasonable default
      if (!userIntent.trim()) {
        const primaryCol = primary.columnNames.find((c) => c.toLowerCase() !== 'id' && c.toLowerCase() !== 'date') || 'metrics';
        setUserIntent(`Executive report and statistical breakdown of ${primaryCol} across ${primary.fileName}`);
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse uploaded file. Please check format.');
      setStagedFile(null);
    } finally {
      setIsParsing(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleProcessFile(file);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      handleProcessFile(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stagedFile) return;
    const finalIntent = userIntent.trim() || `Executive analysis of ${stagedFile.fileName}`;
    onFileParsed(stagedFile, finalIntent);
  };

  return (
    <div
      className={`w-full rounded-2xl transition-all ${
        compact
          ? 'bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 p-4 shadow-sm'
          : 'bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 p-5 sm:p-7 shadow-md'
      }`}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileChange}
        accept=".csv,.xlsx,.xls,.json,.tsv,.txt"
        className="hidden"
        id="dataset-file-input"
      />

      {/* DRAG & DROP ZONE (If no file is currently staged) */}
      {!stagedFile ? (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl cursor-pointer transition-all flex flex-col items-center justify-center text-center ${
            compact ? 'py-6 px-4' : 'py-9 px-6'
          } ${
            isDragOver
              ? 'border-cyan-500 bg-cyan-500/10 dark:bg-cyan-500/10 scale-[1.005]'
              : 'border-stone-400/70 dark:border-stone-700 hover:border-cyan-500/60 dark:hover:border-cyan-500/60 bg-stone-300/55 dark:bg-[#181818] hover:bg-stone-300/75 dark:hover:bg-stone-800/70'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-3">
            {isParsing ? (
              <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <UploadCloud className="w-6 h-6" />
            )}
          </div>
          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-1">
            {isParsing
              ? 'Parsing and validating dataset...'
              : 'Drop CSV, Excel (.xlsx), JSON or text file here'}
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 max-w-sm mb-3">
            or <span className="text-cyan-700 dark:text-cyan-400 font-medium underline underline-offset-2">browse your computer</span> to upload and generate a complete dashboard report & charts.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {['.CSV', '.XLSX', '.XLS', '.JSON', '.TSV'].map((ext) => (
              <span
                key={ext}
                className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700"
              >
                {ext}
              </span>
            ))}
          </div>
        </div>
      ) : (
        /* STAGED FILE PREVIEW & INTENT INPUT */
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between p-3.5 bg-cyan-500/15 dark:bg-cyan-950/40 border border-cyan-600/30 dark:border-cyan-800 rounded-xl">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                {stagedFile.format === 'excel' ? (
                  <FileSpreadsheet className="w-5 h-5" />
                ) : (
                  <FileText className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {stagedFile.fileName}
                  </p>
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-sm bg-cyan-500/20 text-cyan-800 dark:text-cyan-300">
                    {stagedFile.format}
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 flex items-center space-x-2 mt-0.5">
                  <span>{stagedFile.fileSizeFormatted}</span>
                  <span>•</span>
                  <span>{stagedFile.rowCount.toLocaleString()} rows</span>
                  <span>•</span>
                  <span>{stagedFile.columnNames.length} columns</span>
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-stone-700 dark:text-stone-300 hover:text-cyan-700 dark:hover:text-cyan-400 px-2.5 py-1.5 rounded-lg hover:bg-stone-300/75 dark:hover:bg-stone-800 transition"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => setStagedFile(null)}
                className="p-1.5 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 rounded-lg hover:bg-stone-300/75 dark:hover:bg-stone-800 transition"
                title="Remove file"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* User Intent Input */}
          <div>
            <label className="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1.5">
              Analysis Goal & Report Focus
            </label>
            <div className="relative">
              <input
                type="text"
                value={userIntent}
                onChange={(e) => setUserIntent(e.target.value)}
                placeholder="e.g. Generate executive dashboard report with sales performance, margins, and trends..."
                className="w-full bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-cyan-500 transition-all"
              />
            </div>
          </div>

          {/* Quick Intent Chips */}
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] text-stone-600 dark:text-stone-400 font-medium mr-1">
              Quick prompts:
            </span>
            {quickIntents.map((intent) => (
              <button
                key={intent}
                type="button"
                onClick={() => setUserIntent(intent)}
                className="text-[11px] bg-stone-300/75 dark:bg-[#181818] hover:bg-cyan-500/15 hover:text-cyan-700 dark:hover:text-cyan-300 border border-stone-400/50 dark:border-stone-700 px-2.5 py-1 rounded-lg transition text-stone-800 dark:text-stone-200"
              >
                {intent}
              </button>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end space-x-2 pt-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-300/75 dark:hover:bg-stone-800 rounded-xl transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-stone-200 text-white dark:text-stone-900 font-semibold text-xs sm:text-sm rounded-xl transition flex items-center space-x-2 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Generating Dashboard Report...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze & Build Dashboard Report</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Parse error banner */}
      {parseError && (
        <div className="mt-3 p-3 bg-rose-500/15 dark:bg-rose-950/60 border border-rose-600/30 dark:border-rose-800 rounded-xl flex items-start space-x-2.5 text-xs text-rose-800 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Unable to parse file</p>
            <p className="mt-0.5 opacity-90">{parseError}</p>
          </div>
          <button
            type="button"
            onClick={() => setParseError(null)}
            className="text-rose-600 hover:text-rose-800 dark:text-rose-400"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
