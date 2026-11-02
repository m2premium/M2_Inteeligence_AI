import React, { useState, useMemo } from 'react';
import { Search, Download, Table as TableIcon, ArrowUpDown } from 'lucide-react';

interface DataRecordsTableViewProps {
  data: readonly Record<string, unknown>[];
  datasetName: string;
  onExportCsv: () => void;
}

export const DataRecordsTableView: React.FC<DataRecordsTableViewProps> = ({
  data,
  datasetName,
  onExportCsv,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 15;

  const columns = useMemo(() => {
    if (data.length === 0) return [];
    return Object.keys(data[0] || {});
  }, [data]);

  const filteredData = useMemo(() => {
    let list = [...data];
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((row) =>
        Object.values(row).some((val) => String(val).toLowerCase().includes(q))
      );
    }
    if (sortCol) {
      list.sort((a, b) => {
        const valA = a[sortCol];
        const valB = b[sortCol];
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortAsc ? valA - valB : valB - valA;
        }
        return sortAsc
          ? String(valA || '').localeCompare(String(valB || ''))
          : String(valB || '').localeCompare(String(valA || ''));
      });
    }
    return list;
  }, [data, searchTerm, sortCol, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const handleSort = (col: string) => {
    if (sortCol === col) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(col);
      setSortAsc(true);
    }
    setCurrentPage(1);
  };

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      {/* Table Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <TableIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Verified Data Records
            </h2>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Showing {filteredData.length} of {data.length} records in {datasetName}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search records..."
              className="pl-8 pr-3 py-1.5 bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-hidden focus:ring-1 focus:ring-cyan-500 transition w-36 sm:w-48"
            />
          </div>

          <button
            onClick={onExportCsv}
            className="px-3 py-1.5 text-xs font-medium bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-750 text-stone-700 dark:text-stone-300 rounded-xl transition flex items-center space-x-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Table Data View */}
      <div className="overflow-x-auto border border-stone-200 dark:border-stone-800 rounded-xl max-h-[480px]">
        <table className="w-full text-xs text-left">
          <thead className="bg-stone-50 dark:bg-stone-850 border-b border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 sticky top-0 z-10 shadow-xs">
            <tr>
              <th className="py-2.5 px-3 font-mono text-[10px] text-stone-400 w-12">#</th>
              {columns.map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className="py-2.5 px-3 font-semibold uppercase tracking-wider text-[10px] cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800 transition select-none"
                >
                  <div className="flex items-center space-x-1">
                    <span className="truncate">{col}</span>
                    <ArrowUpDown className="w-3 h-3 text-stone-400" />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800 text-stone-800 dark:text-stone-200">
            {paginatedData.map((row, rIdx) => {
              const rowNum = (currentPage - 1) * pageSize + rIdx + 1;
              return (
                <tr
                  key={rIdx}
                  className="hover:bg-cyan-50/40 dark:hover:bg-cyan-950/20 transition-colors"
                >
                  <td className="py-2 px-3 font-mono text-[10px] text-stone-400">{rowNum}</td>
                  {columns.map((col) => (
                    <td key={col} className="py-2 px-3 font-mono text-[11px] whitespace-nowrap">
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
              );
            })}
            {paginatedData.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="py-8 text-center text-xs text-stone-500 dark:text-stone-400"
                >
                  No matching records found for "{searchTerm}"
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-stone-500 dark:text-stone-400">
          <span>
            Page {currentPage} of {totalPages} ({filteredData.length} rows)
          </span>
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
