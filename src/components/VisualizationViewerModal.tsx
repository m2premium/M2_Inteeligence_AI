/**
 * M2 Intelligence AI - Phase 22: Visualization Viewer Modal
 * Supports full-screen zoom, inspection, and high-fidelity rendering
 * for tables, charts, AST trees, and code snippets generated in conversation.
 */

import React from 'react';
import { X, Maximize2, Download, Copy, Check, ArrowLeft } from 'lucide-react';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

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

  useHistoryOverlay({
    id: 'preview:visualization_viewer',
    isOpen,
    tier: 'preview',
    label: title || 'Visualization Preview',
    onClose,
  });

  const handleRequestClose = () => {
    BackNavigationManager.getInstance().requestBack('preview:visualization_viewer');
  };

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyAndReturn = () => {
    navigator.clipboard?.writeText(content);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      handleRequestClose();
    }, 350);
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
      onClick={handleRequestClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-950/70 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m2-skin-modal bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Modal Top Bar */}
        <div className="m2-skin-modal-bar px-4 sm:px-6 py-3.5 border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleRequestClose}
              className="px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-100 dark:bg-[#1c1c1c] dark:hover:bg-[#282828] border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-100 text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
              title="Back to normal chat"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Chat</span>
            </button>
            <div className="p-1.5 bg-stone-200 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-stone-700 dark:text-stone-300 hidden sm:block shrink-0">
              <Maximize2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="vis-modal-title" className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                {title}
              </h3>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 uppercase tracking-wider">{type} Inspection</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="px-2.5 py-1.5 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg hover:bg-stone-200/80 dark:hover:bg-[#181818] transition text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="p-2 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg hover:bg-stone-200/80 dark:hover:bg-[#181818] transition text-xs hidden sm:flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close and return to chat"
              className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 rounded-lg hover:bg-stone-200/80 dark:hover:bg-[#181818] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="m2-skin-panel flex-1 overflow-auto p-5 sm:p-6 font-mono text-xs bg-stone-300/45 dark:bg-[#181818] text-stone-900 dark:text-stone-200 whitespace-pre-wrap leading-relaxed">
          {content}
        </div>

        {/* Modal Footer */}
        <div className="m2-skin-modal-bar px-4 sm:px-6 py-3 border-t border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyAndReturn}
            className="m2-skin-primary-btn px-3.5 py-1.5 rounded-xl bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 text-xs font-semibold hover:opacity-90 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied — Returning...' : 'Copy & Return to Chat'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl border border-stone-400/60 dark:border-stone-700 text-stone-800 dark:text-stone-200 text-xs font-medium hover:bg-stone-200 dark:hover:bg-[#222222] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
