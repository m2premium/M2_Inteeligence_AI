/**
 * M2 Intelligence AI - Pivot Table Export Engine & Modal
 * Exports the actual current pivot table matrix result into:
 * - CSV
 * - XLSX
 * - JSON
 * - TSV
 * Includes complete audit metadata header comments (source datasets, dates, metrics, timestamp).
 */

import React, { useState } from 'react';
import { X, Download, FileSpreadsheet, FileCode, FileText, CheckCircle2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { PivotExecutionResult } from '../../core/visualization/PivotEngine.js';

interface PivotExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: PivotExecutionResult;
}

type ExportFormat = 'csv' | 'xlsx' | 'json' | 'tsv';

export const PivotExportModal: React.FC<PivotExportModalProps> = ({
  isOpen,
  onClose,
  result,
}) => {
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  if (!isOpen) return null;

  const { matrix, config } = result;
  const rowDim = config.rowDimension;
  const colDim = config.colDimension && config.colDimension !== 'none' ? config.colDimension : undefined;
  const metric = `${config.aggregation}(${config.valueMetric})`;

  const generateExportData = () => {
    // Array of objects representing the pivot matrix table
    const tableRows: Record<string, unknown>[] = [];

    for (const rKey of matrix.rowKeys) {
      const rowObj: Record<string, unknown> = {
        [rowDim]: rKey,
      };

      for (const cKey of matrix.colKeys) {
        rowObj[cKey] = matrix.cells[rKey]?.[cKey]?.value ?? '';
      }

      if (colDim) {
        rowObj['Row Total'] = matrix.rowTotals[rKey]?.value ?? '';
      }

      rowObj['Records'] = matrix.rowCounts[rKey] || 0;
      tableRows.push(rowObj);
    }

    // Grand total row
    const grandRowObj: Record<string, unknown> = {
      [rowDim]: 'Grand Total',
    };
    for (const cKey of matrix.colKeys) {
      grandRowObj[cKey] = matrix.colTotals[cKey]?.value ?? '';
    }
    if (colDim) {
      grandRowObj['Row Total'] = matrix.grandTotal?.value ?? '';
    }
    grandRowObj['Records'] = matrix.grandTotal?.count ?? 0;
    tableRows.push(grandRowObj);

    return tableRows;
  };

  const handleDownload = () => {
    setIsExporting(true);
    const tableRows = generateExportData();
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = `M2_Pivot_${rowDim}_by_${config.valueMetric}_${timestampStr}`;

    try {
      if (format === 'json') {
        const payload = {
          metadata: {
            title: 'M2 Intelligence AI Pivot Analysis Result',
            exportTimestamp: new Date().toISOString(),
            sourceDatasets: result.sourceDatasetNames,
            rowDimension: rowDim,
            colDimension: colDim || 'None',
            metric: config.valueMetric,
            aggregation: config.aggregation,
            dateFilterApplied: config.dateFilter?.mode || 'all',
            totalRecordsProcessed: result.summary.filteredRecordCount,
          },
          data: tableRows,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        downloadBlob(blob, `${fileName}.json`);
      } else if (format === 'xlsx') {
        const wb = XLSX.utils.book_new();

        // Metadata sheet
        if (includeMetadata) {
          const metaRows = [
            ['M2 Intelligence AI - Pivot Table Analysis Export'],
            ['Generated At', new Date().toISOString()],
            ['Source Datasets', result.sourceDatasetNames.join(', ')],
            ['Row Dimension', rowDim],
            ['Column Dimension', colDim || 'None'],
            ['Metric Field', config.valueMetric],
            ['Aggregation', config.aggregation],
            ['Date Filter Mode', config.dateFilter?.mode || 'all'],
            ['Date Column', config.dateFilter?.column || 'N/A'],
            ['Filtered Records', result.summary.filteredRecordCount],
            ['Total Loaded Records', result.summary.totalRecordsLoaded],
            [],
          ];
          const metaSheet = XLSX.utils.aoa_to_sheet(metaRows);
          XLSX.utils.book_append_sheet(wb, metaSheet, 'Analysis Metadata');
        }

        // Pivot Result sheet
        const dataSheet = XLSX.utils.json_to_sheet(tableRows);
        XLSX.utils.book_append_sheet(wb, dataSheet, 'Pivot Matrix');

        XLSX.writeFile(wb, `${fileName}.xlsx`);
      } else if (format === 'csv' || format === 'tsv') {
        const wb = XLSX.utils.book_new();
        const dataSheet = XLSX.utils.json_to_sheet(tableRows);
        XLSX.utils.book_append_sheet(wb, dataSheet, 'Pivot');
        const delim = format === 'tsv' ? '\t' : ',';
        const csvOutput = XLSX.utils.sheet_to_csv(dataSheet, { FS: delim });

        let finalOutput = csvOutput;
        if (includeMetadata) {
          const header = [
            `# M2 Intelligence AI Pivot Analysis Export`,
            `# Source Datasets: ${result.sourceDatasetNames.join(', ')}`,
            `# Generated: ${new Date().toISOString()}`,
            `# Metric: ${config.aggregation}(${config.valueMetric})`,
            `# Rows: ${rowDim}`,
            `# Records: ${result.summary.filteredRecordCount}`,
            '',
          ].join('\n');
          finalOutput = header + csvOutput;
        }

        const mime = format === 'tsv' ? 'text/tab-separated-values' : 'text/csv';
        const blob = new Blob([finalOutput], { type: `${mime};charset=utf-8;` });
        downloadBlob(blob, `${fileName}.${format}`);
      }

      setExportSuccess(true);
      setTimeout(() => {
        setExportSuccess(false);
        onClose();
      }, 1200);
    } catch (err) {
      console.error('[Export Error]', err);
    } finally {
      setIsExporting(false);
    }
  };

  const downloadBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-950/60 backdrop-blur-sm">
      <div
        className="relative w-full max-w-md bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-300 dark:border-stone-800 flex items-center justify-between bg-stone-300/75 dark:bg-[#111111]">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Export Pivot Analysis
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Download verified analytical matrix output
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-300 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-2">
              Select Export Format
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'xlsx', label: 'Excel (.xlsx)', desc: 'Full multi-sheet workbook', icon: FileSpreadsheet },
                { id: 'csv', label: 'CSV (.csv)', desc: 'Standard delimited table', icon: FileText },
                { id: 'json', label: 'JSON (.json)', desc: 'Hierarchical payload with schema', icon: FileCode },
                { id: 'tsv', label: 'TSV (.tsv)', desc: 'Tab-separated values', icon: FileText },
              ].map((item) => {
                const Icon = item.icon;
                const isSel = format === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFormat(item.id as ExportFormat)}
                    className={`p-3 rounded-xl border text-left flex flex-col space-y-1 transition cursor-pointer ${
                      isSel
                        ? 'bg-cyan-500/15 dark:bg-cyan-950/60 border-cyan-500 text-cyan-900 dark:text-cyan-100 ring-1 ring-cyan-400'
                        : 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:border-stone-500 dark:hover:border-stone-600'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <Icon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      <span className="text-xs font-bold">{item.label}</span>
                    </div>
                    <span className="text-[10px] text-stone-600 dark:text-stone-400">
                      {item.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2 border-t border-stone-300 dark:border-stone-800">
            <input
              type="checkbox"
              id="chk-metadata"
              checked={includeMetadata}
              onChange={(e) => setIncludeMetadata(e.target.checked)}
              className="rounded text-cyan-600 focus:ring-cyan-500 cursor-pointer"
            />
            <label htmlFor="chk-metadata" className="text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
              Include data provenance and audit metadata header
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-stone-300 dark:border-stone-800 flex items-center justify-between bg-stone-300/75 dark:bg-[#111111]">
          <span className="text-xs text-stone-600 dark:text-stone-400">
            {result.summary.filteredRecordCount.toLocaleString()} records exported
          </span>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isExporting}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer shadow-xs"
          >
            {exportSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Exported!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download {format.toUpperCase()}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
