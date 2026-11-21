/**
 * M2 Intelligence AI - Phase 22: Visualization Viewer Modal
 * Supports full-screen zoom, inspection, and high-fidelity rendering
 * for tables, charts, AST trees, and code snippets generated in conversation.
 */

import React, { useEffect } from 'react';
import { X, Maximize2, Download, Copy, Check } from 'lucide-react';

interface VisualizationViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  type: 'code' | 'table' | 'chart' | 'json';
  content: string;
}

export const VisualizationViewerModal: React.FC<VisualizationViewerModalProps> = ({
  isOpen,
  onClose,
  title,
  type,
  content,
}) => {
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, '_')}.${type === 'json' ? 'json' : 'txt'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vis-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/70 backdrop-blur-xs"
    >
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-stone-200 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-stone-700 dark:text-stone-300">
              <Maximize2 className="w-4 h-4" />
            </div>
            <div>
              <h3 id="vis-modal-title" className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {title}
              </h3>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 uppercase tracking-wider">{type} Inspection</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="p-2 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg hover:bg-stone-200/80 dark:hover:bg-[#181818] transition text-xs flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="p-2 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg hover:bg-stone-200/80 dark:hover:bg-[#181818] transition text-xs flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Close Preview"
              className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 rounded-lg hover:bg-stone-200/80 dark:hover:bg-[#181818] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-auto p-6 font-mono text-xs bg-stone-300/45 dark:bg-[#181818] text-stone-900 dark:text-stone-200 whitespace-pre-wrap leading-relaxed">
          {content}
        </div>
      </div>
    </div>
  );
};
