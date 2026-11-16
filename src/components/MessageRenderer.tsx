/**
 * M2 Intelligence AI - Gemini-Style Rich Message Renderer
 * Renders:
 * - Fluid Markdown formatting (bold, italic, lists, bullet points, headers, blockquotes, inline code)
 * - Gemini clean code cards with language pill, one-click copy, syntax formatting, and expand
 * - Structured markdown tables with clean horizontal gridlines
 * - Action bar under assistant replies: Copy, Thumbs Up, Thumbs Down, Share/Retry, Read Aloud
 */

import React, { useState } from 'react';
import {
  Copy,
  Check,
  Maximize2,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Share2,
  CheckCircle2,
  Volume2,
  VolumeX,
  ShieldAlert,
} from 'lucide-react';

interface MessageRendererProps {
  content: string;
  isUser: boolean;
  onExpandVisualization?: (type: 'code' | 'table' | 'json', content: string, title: string) => void;
  onRetry?: () => void;
  onSpeak?: () => void;
  isSpeaking?: boolean;
}

const MessageRendererComponent: React.FC<MessageRendererProps> = ({
  content,
  isUser,
  onExpandVisualization,
  onRetry,
  onSpeak,
  isSpeaking,
}) => {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const [copiedResponse, setCopiedResponse] = useState(false);
  const [feedback, setFeedback] = useState<'liked' | 'disliked' | null>(null);

  const handleCopyCode = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text);
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  const handleCopyFullResponse = () => {
    navigator.clipboard?.writeText(content);
    setCopiedResponse(true);
    setTimeout(() => setCopiedResponse(false), 2000);
  };

  // Error Card Rendering
  const isError =
    content.startsWith('[Error') ||
    content.startsWith('[Deployment Engine Error]') ||
    content.startsWith('Error:') ||
    content.toLowerCase().includes('failure:');

  if (isError) {
    return (
      <div className="p-4 bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl space-y-2 text-xs text-rose-900 dark:text-rose-100 max-w-2xl">
        <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-semibold">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Notice</span>
        </div>
        <p className="text-xs leading-relaxed text-rose-800 dark:text-rose-200">{content}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-2 px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry
          </button>
        )}
      </div>
    );
  }

  // Parse code blocks (```lang ... ```)
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const elements: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockIndex = 0;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const textChunk = content.substring(lastIndex, match.index);
      elements.push(
        <FormattedText key={`txt-${blockIndex}`} text={textChunk} isUser={isUser} onExpand={onExpandVisualization} />
      );
    }

    const language = match[1] || 'code';
    const codeContent = match[2].trim();
    const currentIdx = blockIndex;

    elements.push(
      <div
        key={`code-block-${blockIndex}`}
        className="my-3.5 rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-900 dark:bg-stone-950 text-stone-100 font-mono text-xs shadow-sm max-w-full"
      >
        {/* Gemini-style Code Top Bar */}
        <div className="px-4 py-2.5 bg-stone-850 dark:bg-stone-900/90 border-b border-stone-800 flex items-center justify-between text-[11px] text-stone-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-semibold uppercase tracking-wider text-stone-300">
              {language}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyCode(codeContent, currentIdx)}
              className="px-2 py-1 rounded-md hover:bg-stone-700/60 text-stone-300 hover:text-white flex items-center gap-1.5 transition cursor-pointer text-xs"
              title="Copy code"
            >
              {copiedCodeIdx === currentIdx ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-medium">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            {onExpandVisualization && (
              <button
                type="button"
                onClick={() =>
                  onExpandVisualization('code', codeContent, `${language.toUpperCase()} Snippet`)
                }
                title="Fullscreen expand"
                className="p-1 rounded-md hover:bg-stone-700/60 text-stone-400 hover:text-white transition cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Code Content */}
        <pre className="p-4 overflow-x-auto whitespace-pre leading-relaxed text-emerald-300 selection:bg-emerald-950 font-mono text-[12.5px]">
          <code>{codeContent}</code>
        </pre>
      </div>
    );

    lastIndex = match.index + match[0].length;
    blockIndex++;
  }

  if (lastIndex < content.length) {
    const trailing = content.substring(lastIndex);
    elements.push(
      <FormattedText key="txt-tail" text={trailing} isUser={isUser} onExpand={onExpandVisualization} />
    );
  }

  return (
    <div className="space-y-2">
      <div className="space-y-2">{elements}</div>

      {/* Gemini-Style Action Bar under Assistant Responses */}
      {!isUser && (
        <div className="pt-2 flex items-center gap-1 sm:gap-2 text-emerald-600/70 dark:text-emerald-400/70 text-xs">
          {/* Copy response */}
          <button
            type="button"
            onClick={handleCopyFullResponse}
            className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 transition cursor-pointer flex items-center gap-1 text-[11px]"
            title="Copy response"
          >
            {copiedResponse ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400 text-[11px]">Copied</span>
              </>
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Thumbs Up */}
          <button
            type="button"
            onClick={() => setFeedback(feedback === 'liked' ? null : 'liked')}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              feedback === 'liked'
                ? 'text-emerald-600 bg-emerald-100/80 dark:bg-emerald-950/60'
                : 'hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600/80 dark:text-emerald-400'
            }`}
            title="Good response"
          >
            <ThumbsUp className="w-3.5 h-3.5" />
          </button>

          {/* Thumbs Down */}
          <button
            type="button"
            onClick={() => setFeedback(feedback === 'disliked' ? null : 'disliked')}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              feedback === 'disliked'
                ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                : 'hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600/80 dark:text-emerald-400'
            }`}
            title="Bad response"
          >
            <ThumbsDown className="w-3.5 h-3.5" />
          </button>

          {/* Read Aloud Voice Button */}
          {onSpeak && (
            <button
              type="button"
              onClick={onSpeak}
              className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-[11px] ${
                isSpeaking
                  ? 'text-emerald-700 bg-emerald-100 dark:bg-emerald-900/60 animate-pulse font-medium'
                  : 'hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
              }`}
              title={isSpeaking ? 'Stop voice' : 'Listen aloud'}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </>
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {/* Retry / Regenerate */}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 transition cursor-pointer"
              title="Regenerate / Retry"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const MessageRenderer = React.memo(MessageRendererComponent);

/**
 * Formats Markdown paragraphs, lists, bold text, inline code, and tables
 * User text: Blue styling
 * Assistant text: Green styling
 */
const FormattedText: React.FC<{
  text: string;
  isUser: boolean;
  onExpand?: (type: 'table' | 'json', content: string, title: string) => void;
}> = ({ text, isUser, onExpand }) => {
  // Check for Markdown table
  if (text.includes('|') && text.includes('\n|') && text.includes('---')) {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const tableLines = lines.filter((l) => l.startsWith('|') && l.endsWith('|'));

    if (tableLines.length >= 2) {
      const headerCols = tableLines[0]
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      const bodyRows = tableLines.slice(2).map((row) =>
        row
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim())
      );

      return (
        <div className="my-3 space-y-1.5">
          <div className="flex justify-between items-center text-[11px] text-emerald-600/70 dark:text-emerald-400/70">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Data Table</span>
            {onExpand && (
              <button
                onClick={() => onExpand('table', text, 'Data Table')}
                className="hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1 text-[11px]"
              >
                <Maximize2 className="w-3 h-3" />
                Expand
              </button>
            )}
          </div>
          <div className="overflow-x-auto border border-emerald-200 dark:border-emerald-800/60 rounded-xl">
            <table className="min-w-full divide-y divide-emerald-200 dark:divide-emerald-800/60 text-xs">
              <thead className="bg-emerald-50/70 dark:bg-emerald-950/40 font-semibold text-emerald-900 dark:text-emerald-200">
                <tr>
                  {headerCols.map((col, cIdx) => (
                    <th key={cIdx} className="px-3.5 py-2 text-left font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/30 bg-white dark:bg-stone-900">
                {bodyRows.map((r, rIdx) => (
                  <tr key={rIdx} className="hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20">
                    {r.map((cell, cellIdx) => (
                      <td key={cellIdx} className="px-3.5 py-2 text-emerald-800 dark:text-emerald-300">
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

  // Format paragraphs and list items
  const lines = text.split('\n');

  // Text color classes: Blue for user, Green for assistant
  const textColor = isUser
    ? 'text-blue-900 dark:text-blue-100'
    : 'text-emerald-700 dark:text-emerald-400 font-medium';

  const headingColor = isUser
    ? 'text-blue-950 dark:text-blue-50 font-bold'
    : 'text-emerald-800 dark:text-emerald-300 font-bold';

  const bulletDotColor = isUser
    ? 'bg-blue-500 dark:bg-blue-400'
    : 'bg-emerald-500 dark:bg-emerald-400';

  return (
    <div className={`space-y-1.5 leading-relaxed text-[15px] ${textColor}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // Heading 3 / ###
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={idx} className={`text-base font-bold ${headingColor} pt-2 pb-1`}>
              {renderInlineMarkdown(trimmed.replace(/^###\s+/, ''), isUser)}
            </h3>
          );
        }

        // Heading 2 / ##
        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={idx} className={`text-lg font-bold ${headingColor} pt-3 pb-1`}>
              {renderInlineMarkdown(trimmed.replace(/^##\s+/, ''), isUser)}
            </h2>
          );
        }

        // Heading 1 / #
        if (trimmed.startsWith('# ')) {
          return (
            <h1 key={idx} className={`text-xl font-extrabold ${headingColor} pt-3 pb-1`}>
              {renderInlineMarkdown(trimmed.replace(/^#\s+/, ''), isUser)}
            </h1>
          );
        }

        // Bullet list item (- or *)
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className={`w-1.5 h-1.5 rounded-full ${bulletDotColor} mt-2 shrink-0`} />
              <div className="flex-1">
                {renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''), isUser)}
              </div>
            </div>
          );
        }

        // Numbered list item (1. 2. etc)
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className={`font-semibold shrink-0 text-sm ${isUser ? 'text-blue-600 dark:text-blue-300' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {numMatch[1]}.
              </span>
              <div className="flex-1">
                {renderInlineMarkdown(numMatch[2], isUser)}
              </div>
            </div>
          );
        }

        // Blockquote
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className={`border-l-3 pl-3 italic py-0.5 ${
                isUser
                  ? 'border-blue-400 text-blue-800 dark:text-blue-200'
                  : 'border-emerald-500 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              {renderInlineMarkdown(trimmed.replace(/^>\s+/, ''), isUser)}
            </blockquote>
          );
        }

        // Regular paragraph
        return (
          <p key={idx}>
            {renderInlineMarkdown(trimmed, isUser)}
          </p>
        );
      })}
    </div>
  );
};

/**
 * Handles inline bold (**text**), code (`code`), and italics (*text*)
 */
function renderInlineMarkdown(str: string, isUser: boolean): React.ReactNode {
  const parts = str.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong
          key={i}
          className={`font-bold ${isUser ? 'text-blue-950 dark:text-white' : 'text-emerald-800 dark:text-emerald-200'}`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className={`px-1.5 py-0.5 rounded font-mono text-[13px] border ${
            isUser
              ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-900 dark:text-blue-100 border-blue-200 dark:border-blue-800'
              : 'bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
