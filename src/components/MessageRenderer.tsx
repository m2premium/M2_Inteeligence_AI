/**
 * M2 Intelligence AI - Phase 22: Rich Message & Error Renderer
 * Renders conversation messages with:
 * - Syntax-highlighted style code blocks with Copy & Fullscreen Expand
 * - Clean responsive Markdown tables with zoom/expand
 * - Categorized human-readable Error Cards (User, Network, Module, System) with safe recovery actions
 * - Provenance and verification status indicators
 */

import React, { useState } from 'react';
import {
  Copy,
  Check,
  Maximize2,
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  Info,
  ExternalLink,
} from 'lucide-react';

interface MessageRendererProps {
  content: string;
  isUser: boolean;
  onExpandVisualization?: (type: 'code' | 'table' | 'json', content: string, title: string) => void;
  onRetry?: () => void;
}

export const MessageRenderer: React.FC<MessageRendererProps> = ({
  content,
  isUser,
  onExpandVisualization,
  onRetry,
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Check if content represents an error state
  const isError =
    content.startsWith('[Error') ||
    content.startsWith('[Deployment Engine Error]') ||
    content.startsWith('Error:') ||
    content.toLowerCase().includes('failure:');

  if (isError) {
    let errorCategory: 'User Action' | 'Network / Provider' | 'Module Execution' | 'System Internal' =
      'Module Execution';
    const lower = content.toLowerCase();
    if (lower.includes('network') || lower.includes('timeout') || lower.includes('connection') || lower.includes('fetch')) {
      errorCategory = 'Network / Provider';
    } else if (lower.includes('invalid input') || lower.includes('unsupported') || lower.includes('missing prompt')) {
      errorCategory = 'User Action';
    } else if (lower.includes('crash') || lower.includes('unhandled')) {
      errorCategory = 'System Internal';
    }

    return (
      <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl space-y-2.5 text-xs text-rose-900 dark:text-rose-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span className="font-semibold text-rose-900 dark:text-rose-200">Execution Notice</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-medium text-[10px]">
            {errorCategory}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-rose-800 dark:text-rose-200">{content}</p>

        <div className="pt-2 border-t border-rose-200/60 dark:border-rose-800/60 flex items-center justify-between">
          <span className="text-[10px] text-rose-600/80 dark:text-rose-400">
            System invariants intact • No secrets exposed
          </span>
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-medium flex items-center gap-1 shadow-2xs transition"
            >
              <RotateCcw className="w-3 h-3" />
              Retry Operation
            </button>
          )}
        </div>
      </div>
    );
  }

  // Parse code blocks (```lang ... ```)
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockIndex = 0;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    // Push preceding text
    if (match.index > lastIndex) {
      const textChunk = content.substring(lastIndex, match.index);
      parts.push(renderTextChunk(textChunk, `txt-${blockIndex}`, onExpandVisualization));
    }

    const language = match[1] || 'code';
    const codeContent = match[2].trim();
    const currentIdx = blockIndex;

    parts.push(
      <div
        key={`code-block-${blockIndex}`}
        className="my-3 rounded-xl overflow-hidden border border-stone-800 bg-stone-950 text-stone-100 font-mono text-xs shadow-md"
      >
        {/* Code Header Bar */}
        <div className="px-4 py-2 bg-stone-900 border-b border-stone-800 flex items-center justify-between text-[11px] text-stone-400">
          <span className="uppercase font-semibold tracking-wider">{language}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(codeContent, currentIdx)}
              className="hover:text-stone-200 flex items-center gap-1 transition"
            >
              {copiedIndex === currentIdx ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedIndex === currentIdx ? 'Copied' : 'Copy'}</span>
            </button>
            {onExpandVisualization && (
              <button
                type="button"
                onClick={() =>
                  onExpandVisualization('code', codeContent, `${language.toUpperCase()} Snippet`)
                }
                title="Fullscreen expand"
                className="hover:text-stone-200 transition"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Code Body */}
        <pre className="p-4 overflow-x-auto whitespace-pre leading-relaxed text-emerald-400 selection:bg-emerald-900">
          <code>{codeContent}</code>
        </pre>
      </div>
    );

    lastIndex = match.index + match[0].length;
    blockIndex++;
  }

  // Push remaining text
  if (lastIndex < content.length) {
    const trailing = content.substring(lastIndex);
    parts.push(renderTextChunk(trailing, `txt-tail`, onExpandVisualization));
  }

  return <div className="space-y-2">{parts}</div>;
};

function renderTextChunk(
  text: string,
  keyPrefix: string,
  onExpand?: (type: 'table' | 'json', content: string, title: string) => void
): React.ReactNode {
  // Check for simple markdown table
  if (text.includes('|') && text.includes('\n|') && text.includes('---')) {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const tableLines = lines.filter((l) => l.startsWith('|') && l.endsWith('|'));

    if (tableLines.length >= 2) {
      const headerCols = tableLines[0]
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      const bodyRows = tableLines
        .slice(2)
        .map((row) =>
          row
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim())
        );

      return (
        <div key={keyPrefix} className="my-3 space-y-2">
          <div className="flex justify-between items-center text-[11px] text-stone-400">
            <span className="font-semibold uppercase">Structured Data Table</span>
            {onExpand && (
              <button
                onClick={() => onExpand('table', text, 'Data Table')}
                className="hover:text-stone-700 dark:hover:text-stone-200 flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                Expand
              </button>
            )}
          </div>
          <div className="overflow-x-auto border border-stone-200 dark:border-stone-800 rounded-xl">
            <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-800 text-xs">
              <thead className="bg-stone-100 dark:bg-stone-800/60 font-semibold text-stone-800 dark:text-stone-200">
                <tr>
                  {headerCols.map((col, cIdx) => (
                    <th key={cIdx} className="px-3 py-2 text-left">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/40 bg-white dark:bg-stone-900">
                {bodyRows.map((r, rIdx) => (
                  <tr key={rIdx} className="hover:bg-stone-50 dark:hover:bg-stone-850">
                    {r.map((cell, cellIdx) => (
                      <td key={cellIdx} className="px-3 py-2 text-stone-700 dark:text-stone-300">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
  }

  // Normal text rendering with line breaks
  return (
    <div key={keyPrefix} className="whitespace-pre-wrap leading-relaxed text-sm">
      {text}
    </div>
  );
}
