/**
 * M2 Intelligence AI - Clean Conversational Message Renderer
 * Renders:
 * - High-legibility Markdown prose (headings, bold, italics, strikethrough, inline code, lists, tables, blockquotes)
 * - Syntax-clean fenced code blocks with language label, one-click Copy, and fullscreen expand
 * - ChatGPT-style action bar: Copy, Read Aloud (natural voice), Regenerate, Feedback, and Edit for user prompts
 */

import React, { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  Maximize2,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Volume2,
  VolumeX,
  ShieldAlert,
  Pencil,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Globe,
  Terminal,
  Hammer,
  Download,
  FileText,
  FileSpreadsheet,
} from 'lucide-react';
import type {
  AgentToolStepTrace,
  GroundingSource,
  ReasoningEngineProfile,
} from '../core/contracts/neural.js';
import {
  downloadAsExcel,
  downloadAsPdf,
  parseMarkdownForExport,
} from '../utils/chatFileExporter.js';
import { sanitizeCmdInstructionPayload } from '../utils/cmdSanitizer.js';
import { CmdActionStatusStore } from '../core/chat/CmdActionStatusStore.js';

export { sanitizeCmdInstructionPayload };

interface MessageRendererProps {
  content: string;
  thinkingContent?: string;
  sources?: readonly GroundingSource[];
  toolSteps?: readonly AgentToolStepTrace[];
  reasoningProfile?: ReasoningEngineProfile;
  isThinking?: boolean;
  isUser: boolean;
  isStreaming?: boolean;
  isInterrupted?: boolean;
  errorNotice?: string;
  showDownloadLinks?: boolean;
  downloadTitleHint?: string;
  onExpandVisualization?: (type: 'code' | 'table' | 'json', content: string, title: string) => void;
  onRetry?: () => void;
  onSpeak?: () => void;
  isSpeaking?: boolean;
  onEdit?: () => void;
  onOpenInAppBuilder?: (code: string, language: string) => void;
  onSendToDevEnv?: (content: string, language?: string, titleHint?: string) => void;
}

function isCmdInstructionBlock(language: string, body: string): boolean {
  const lang = language.toLowerCase().trim();
  if (lang === 'm2cmd' || lang === 'cmd-instruction' || lang === 'cmd' || lang === 'command') {
    return body.trim().length > 0;
  }
  return false;
}

function parseCmdInstructionMeta(rawBody: string): {
  heading: string;
  version: string;
  bodyText: string;
} {
  const cleaned = sanitizeCmdInstructionPayload(rawBody);
  const lines = cleaned.split('\n');
  let heading = 'CMD Instruction';
  let version = 'v1.0.0';
  const remainingLines: string[] = [];
  let foundHeading = false;
  let foundVersion = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!foundHeading && trimmed.length > 0 && !/^(?:target\s+)?version\s*[:\-]/i.test(trimmed)) {
      const cleanedTitle = trimmed
        .replace(/^#{1,6}\s*/, '')
        .replace(/^\*\*|\*\*$/g, '')
        .replace(/^`|`$/g, '')
        .trim();
      if (cleanedTitle.length > 0) {
        heading = cleanedTitle;
        foundHeading = true;
        continue;
      }
    }

    if (!foundVersion) {
      const verMatch = trimmed.match(/^(?:\*\*)?(?:target\s+)?version(?:\*\*)?\s*[:\-]\s*(.+)$/i);
      if (verMatch) {
        version = verMatch[1].replace(/\*\*/g, '').trim() || 'v1.0.0';
        foundVersion = true;
        continue;
      }
    }

    remainingLines.push(rawLine);
  }

  return {
    heading,
    version,
    bodyText: remainingLines.join('\n').trim(),
  };
}

const MessageRendererComponent: React.FC<MessageRendererProps> = ({
  content,
  thinkingContent,
  sources,
  toolSteps,
  reasoningProfile,
  isThinking,
  isUser,
  isStreaming,
  isInterrupted,
  errorNotice,
  showDownloadLinks,
  downloadTitleHint,
  onExpandVisualization,
  onRetry,
  onSpeak,
  isSpeaking,
  onEdit,
  onOpenInAppBuilder,
  onSendToDevEnv,
}) => {
  const safeContent = typeof content === 'string' ? content : String(content ?? '');
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const [copiedResponse, setCopiedResponse] = useState(false);
  const [feedback, setFeedback] = useState<'liked' | 'disliked' | null>(null);
  const [collapsedCmdCards, setCollapsedCmdCards] = useState<Record<number, boolean>>({});
  const [downloadedFormat, setDownloadedFormat] = useState<'pdf' | 'excel' | null>(null);
  const [actionStatusRev, setActionStatusRev] = useState(0);

  useEffect(() => {
    return CmdActionStatusStore.subscribe(() => {
      setActionStatusRev((v) => v + 1);
    });
  }, []);
  void actionStatusRev;

  const handleTriggerFileDownload = (format: 'pdf' | 'excel') => {
    try {
      if (format === 'pdf') {
        downloadAsPdf(safeContent, downloadTitleHint);
      } else {
        downloadAsExcel(safeContent, downloadTitleHint);
      }
      setDownloadedFormat(format);
      setTimeout(() => setDownloadedFormat((prev) => (prev === format ? null : prev)), 3000);
    } catch (err) {
      console.error(`[M2 File Export] Failed generating ${format}:`, err);
    }
  };

  const toggleCmdCollapse = (idx: number) => {
    setCollapsedCmdCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopyCode = (
    text: string,
    idx: number,
    meta?: { kind: 'cmd' | 'code'; title?: string }
  ) => {
    navigator.clipboard?.writeText(text);
    CmdActionStatusStore.markCopied(meta?.kind || 'code', text, { title: meta?.title });
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  const handleCopyFullResponse = () => {
    navigator.clipboard?.writeText(safeContent);
    setCopiedResponse(true);
    setTimeout(() => setCopiedResponse(false), 2000);
  };

  // Error Card Rendering
  const isError =
    safeContent.startsWith('[Error') ||
    safeContent.startsWith('[Deployment Engine Error]') ||
    safeContent.startsWith('Error:');

  if (isError) {
    return (
      <div className="p-4 bg-rose-50/90 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/70 rounded-2xl space-y-2.5 text-sm text-rose-900 dark:text-rose-100 max-w-2xl">
        <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-semibold text-xs">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Unable to complete response</span>
        </div>
        <p className="text-sm leading-relaxed text-rose-800 dark:text-rose-200">{safeContent}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  const renderFenceBlock = (language: string, codeContent: string, currentIdx: number) => {
    if (isCmdInstructionBlock(language, codeContent)) {
      const pureInstruction = sanitizeCmdInstructionPayload(codeContent);
      const { heading, version, bodyText } = parseCmdInstructionMeta(pureInstruction);
      const isCopied = copiedCodeIdx === currentIdx;
      const isCollapsed = Boolean(collapsedCmdCards[currentIdx]);
      const persistentState = CmdActionStatusStore.getStatus('cmd', pureInstruction).status;

      const isDarkHeader = persistentState === 'copied' || persistentState === 'sent';

      const cmdCardBorder =
        persistentState === 'sent'
          ? 'border-2 border-emerald-700 dark:border-emerald-400'
          : persistentState === 'copied'
          ? 'border-2 border-blue-700 dark:border-blue-400'
          : 'border-2 border-amber-500 dark:border-amber-500';

      const cmdHeaderBg =
        persistentState === 'sent'
          ? 'bg-emerald-700 dark:bg-emerald-700 border-b-2 border-emerald-900 dark:border-emerald-400 text-white'
          : persistentState === 'copied'
          ? 'bg-blue-700 dark:bg-blue-700 border-b-2 border-blue-900 dark:border-blue-400 text-white'
          : 'bg-amber-200 dark:bg-amber-900/90 border-b-2 border-amber-500 dark:border-amber-500 text-amber-950 dark:text-amber-50';

      const cmdBadgeClass =
        persistentState === 'sent'
          ? 'bg-white text-emerald-900 border-white shadow-xs'
          : persistentState === 'copied'
          ? 'bg-white text-blue-900 border-white shadow-xs'
          : 'bg-amber-500/25 text-amber-950 border-amber-700/50 dark:bg-amber-400/25 dark:text-amber-100 dark:border-amber-400/60';

      const cmdBadgeLabel =
        persistentState === 'sent'
          ? 'Sent to Dev'
          : persistentState === 'copied'
          ? 'Copied'
          : 'Not Copied';

      const cmdIconBg =
        persistentState === 'sent'
          ? 'border-white/70 bg-emerald-800 text-white'
          : persistentState === 'copied'
          ? 'border-white/70 bg-blue-800 text-white'
          : 'border-amber-600 bg-amber-100 text-amber-900 dark:bg-amber-800 dark:text-amber-100';

      return (
        <div
          key={`cmd-card-${currentIdx}`}
          data-action-status={persistentState}
          className={`m2-cmd-card my-3.5 rounded-2xl overflow-hidden ${cmdCardBorder} bg-stone-50/95 dark:bg-[#171717] shadow-sm max-w-full`}
        >
          {/* Persistent High-Contrast CMD Header (amber=not copied, deep blue=copied, deep emerald=sent to dev) */}
          <div className={`px-4 py-3 ${cmdHeaderBg} flex items-center justify-between gap-3 transition-colors`}>
            <button
              type="button"
              onClick={() => toggleCmdCollapse(currentIdx)}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
              title={isCollapsed ? 'Expand CMD instruction' : 'Minimize CMD card'}
            >
              <span
                aria-hidden="true"
                className={`w-8 h-8 rounded-full border ${cmdIconBg} flex items-center justify-center shrink-0`}
              >
                <Terminal className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h4
                    className={`text-sm sm:text-[15px] font-bold tracking-tight truncate ${
                      isDarkHeader ? 'text-white' : 'text-stone-950 dark:text-white'
                    }`}
                  >
                    {heading}
                  </h4>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase tracking-wide ${cmdBadgeClass}`}
                  >
                    {cmdBadgeLabel}
                  </span>
                </div>
                <div
                  className={`flex items-center gap-1.5 text-[11px] font-mono ${
                    isDarkHeader ? 'text-white/90' : 'text-amber-950/85 dark:text-amber-100/90'
                  }`}
                >
                  <span>CMD Instruction</span>
                  <span aria-hidden="true">·</span>
                  <span>{version}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 group-hover:underline">
                    {isCollapsed ? (
                      <>
                        <ChevronRight className="w-3 h-3" />
                        <span>Open</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3 h-3" />
                        <span>Minimize</span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyCode(pureInstruction, currentIdx, { kind: 'cmd', title: heading })}
                className={`px-2.5 py-1.5 rounded-lg border inline-flex items-center gap-1.5 transition cursor-pointer text-xs font-semibold ${
                  isDarkHeader
                    ? 'bg-white/15 hover:bg-white/25 border-white/40 text-white'
                    : 'bg-white/85 hover:bg-white dark:bg-[#242424] dark:hover:bg-[#2f2f2f] border-amber-500/60 dark:border-stone-700 text-stone-900 dark:text-stone-100'
                }`}
                title="Copy CMD instruction"
                aria-label="Copy CMD instruction"
              >
                {isCopied ? (
                  <>
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isDarkHeader ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    />
                    <span className="font-bold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              {onSendToDevEnv && (
                <button
                  type="button"
                  onClick={() => {
                    CmdActionStatusStore.markSentToDev('cmd', pureInstruction, { title: heading });
                    onSendToDevEnv(pureInstruction, 'cmd', heading);
                  }}
                  className={`m2-dev-env-btn px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer text-xs font-bold ${
                    isDarkHeader
                      ? 'bg-white hover:bg-stone-100 text-stone-950 shadow-xs'
                      : 'bg-stone-950 hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-stone-950'
                  }`}
                  title="Send CMD instruction to Development Environment"
                  aria-label="Send CMD instruction to Development Environment"
                >
                  <Hammer className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xs:inline">Send to Dev Env</span>
                </button>
              )}
              {onExpandVisualization && (
                <button
                  type="button"
                  onClick={() => onExpandVisualization('code', pureInstruction, heading)}
                  title="Expand CMD instruction"
                  aria-label="Expand CMD instruction"
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    isDarkHeader
                      ? 'hover:bg-white/20 text-white'
                      : 'hover:bg-black/10 dark:hover:bg-[#2a2a2a] text-stone-800 dark:text-stone-200'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Formatted Step-by-Step CMD Instruction Body */}
          {!isCollapsed && (
            <div className="p-4 sm:p-5 text-sm text-stone-800 dark:text-stone-100">
              {bodyText ? (
                <FormattedText
                  text={bodyText}
                  isUser={false}
                  onExpand={onExpandVisualization}
                  onDownloadFormat={showDownloadLinks ? handleTriggerFileDownload : undefined}
                />
              ) : (
                <p className="text-xs text-stone-500 dark:text-stone-400 italic">Preparing instruction steps...</p>
              )}
            </div>
          )}
        </div>
      );
    }

    const codePersistentState = CmdActionStatusStore.getStatus('code', codeContent).status;
    const codeCardBorder =
      codePersistentState === 'sent'
        ? 'border-2 border-emerald-600 dark:border-emerald-400'
        : codePersistentState === 'copied'
        ? 'border-2 border-blue-600 dark:border-blue-400'
        : 'border-2 border-amber-500 dark:border-amber-500';
    const codeHeaderBg =
      codePersistentState === 'sent'
        ? 'bg-emerald-700 border-b-2 border-emerald-900 dark:border-emerald-400 text-white'
        : codePersistentState === 'copied'
        ? 'bg-blue-700 border-b-2 border-blue-900 dark:border-blue-400 text-white'
        : 'bg-amber-800 border-b-2 border-amber-600 text-amber-50';
    const codeBadgeClass =
      codePersistentState === 'sent'
        ? 'bg-white text-emerald-900 border-white shadow-xs'
        : codePersistentState === 'copied'
        ? 'bg-white text-blue-900 border-white shadow-xs'
        : 'bg-amber-200 text-amber-950 border-amber-300';
    const codeBadgeLabel =
      codePersistentState === 'sent'
        ? 'Sent to Dev'
        : codePersistentState === 'copied'
        ? 'Copied'
        : 'Not Copied';

    return (
      <div
        key={`code-block-${currentIdx}`}
        data-action-status={codePersistentState}
        className={`my-3.5 rounded-xl overflow-hidden ${codeCardBorder} bg-stone-950 text-stone-100 font-mono text-xs max-w-full`}
      >
        <div className={`px-3.5 py-2.5 ${codeHeaderBg} flex items-center justify-between text-[11px] transition-colors`}>
          <div className="flex items-center gap-2">
            <span className="font-bold lowercase text-white">{language || 'code'}</span>
            <span className={`px-2 py-0.5 rounded border font-sans text-[10px] font-extrabold uppercase tracking-wide ${codeBadgeClass}`}>
              {codeBadgeLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                handleCopyCode(codeContent, currentIdx, {
                  kind: 'code',
                  title: `${(language || 'code').toUpperCase()} Snippet`,
                })
              }
              className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white border border-white/30 inline-flex items-center gap-1.5 transition cursor-pointer text-xs font-semibold"
              title="Copy code"
            >
              {copiedCodeIdx === currentIdx ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white" />
                  <span className="text-white font-bold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy code</span>
                </>
              )}
            </button>
            {(onSendToDevEnv || onOpenInAppBuilder) && (
              <button
                type="button"
                onClick={() => {
                  CmdActionStatusStore.markSentToDev('code', codeContent, {
                    title: `${(language || 'code').toUpperCase()} Snippet`,
                  });
                  if (onSendToDevEnv) {
                    onSendToDevEnv(codeContent, language, `${language.toUpperCase()} Snippet`);
                  } else if (onOpenInAppBuilder) {
                    onOpenInAppBuilder(codeContent, language);
                  }
                }}
                className="px-2.5 py-1 rounded-md bg-white hover:bg-stone-100 text-stone-950 inline-flex items-center gap-1 transition cursor-pointer text-xs font-bold shadow-xs"
                title="Send to Development Environment"
              >
                <Hammer className="w-3.5 h-3.5" />
                <span>Send to Dev Env</span>
              </button>
            )}
            {onExpandVisualization && (
              <button
                type="button"
                onClick={() =>
                  onExpandVisualization('code', codeContent, `${language.toUpperCase()} Snippet`)
                }
                title="Expand code"
                className="p-1 rounded-md hover:bg-white/20 text-white transition cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <pre className="p-4 overflow-x-auto whitespace-pre leading-relaxed text-stone-100 font-mono text-[13px]">
          <code>{codeContent}</code>
        </pre>
      </div>
    );
  };

  // Parse fenced code & CMD blocks (handles both completed fences and open trailing fence during streaming)
  const codeBlockRegex = isStreaming
    ? /```([a-zA-Z0-9_-]*)\n([\s\S]*?)(?:```|$)/g
    : /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const elements: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockIndex = 0;

  while ((match = codeBlockRegex.exec(safeContent)) !== null) {
    if (match.index > lastIndex) {
      const textChunk = safeContent.substring(lastIndex, match.index);
      elements.push(
        <FormattedText
          key={`txt-${blockIndex}`}
          text={textChunk}
          isUser={isUser}
          onExpand={onExpandVisualization}
          onDownloadFormat={!isUser && showDownloadLinks ? handleTriggerFileDownload : undefined}
        />
      );
    }

    const language = match[1] || 'code';
    const codeContent = match[2].trim();
    elements.push(renderFenceBlock(language, codeContent, blockIndex));

    lastIndex = match.index + match[0].length;
    blockIndex++;
  }

  if (lastIndex < safeContent.length) {
    const trailing = safeContent.substring(lastIndex);
    elements.push(
      <FormattedText
        key="txt-tail"
        text={trailing}
        isUser={isUser}
        onExpand={onExpandVisualization}
        onDownloadFormat={!isUser && showDownloadLinks ? handleTriggerFileDownload : undefined}
      />
    );
  }

  const shouldShowDownloadLinks =
    !isUser &&
    !isStreaming &&
    safeContent.trim().length > 0 &&
    Boolean(showDownloadLinks);

  const exportFileBase = shouldShowDownloadLinks
    ? parseMarkdownForExport(safeContent, downloadTitleHint).fileBaseName
    : 'M2_Export';

  // Keep optional metadata props referenced without displaying reasoning/thought cards in result output
  void thinkingContent;
  void toolSteps;
  void reasoningProfile;
  void isThinking;

  return (
    <div className="space-y-2 group min-w-0 max-w-full">
      {(elements.length > 0 || isStreaming) && (
        <div className="space-y-2 min-w-0 max-w-full">
          {elements}
          {isStreaming && (
            <span className="inline-block w-2 h-4 ml-1 align-middle bg-stone-400 dark:bg-stone-500 animate-pulse rounded-xs" />
          )}
        </div>
      )}

      {/* User Message Actions (Edit & Copy) */}
      {isUser && !isStreaming && (
        <div className="pt-1 flex items-center justify-end gap-1 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-stone-500 dark:text-stone-400">
          <button
            type="button"
            onClick={handleCopyFullResponse}
            className="p-1.5 rounded-lg hover:bg-stone-200/70 dark:hover:bg-stone-700/70 transition cursor-pointer"
            title="Copy message"
          >
            {copiedResponse ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          {onSendToDevEnv && (
            <button
              type="button"
              onClick={() => onSendToDevEnv(safeContent, undefined, 'User Prompt / Payload')}
              className="px-2 py-1 rounded-lg hover:bg-stone-200/70 dark:hover:bg-stone-700/70 transition cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold"
              title="Send to Development Environment"
            >
              <Hammer className="w-3.5 h-3.5" />
              <span>Dev Env</span>
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="p-1.5 rounded-lg hover:bg-stone-200/70 dark:hover:bg-stone-700/70 transition cursor-pointer"
              title="Edit message"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Grounded Web Sources */}
      {!isUser && sources && sources.length > 0 && (
        <div className="pt-2 border-t border-stone-200/70 dark:border-stone-800/80 space-y-1.5 min-w-0 max-w-full">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500 dark:text-stone-400">
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>Sources</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 min-w-0 max-w-full">
            {sources.map((src, idx) => {
              let hostname = src.uri;
              let safeHref: string | null = null;
              try {
                const parsed = new URL(src.uri);
                if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                  safeHref = parsed.href;
                }
                hostname = parsed.hostname.replace(/^www\./, '');
              } catch {}
              if (!safeHref) {
                return (
                  <span
                    key={`${src.uri}-${idx}`}
                    className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400 max-w-full min-w-0"
                    title={src.title}
                  >
                    <span className="truncate">{src.title || hostname}</span>
                  </span>
                );
              }
              return (
                <a
                  key={`${safeHref}-${idx}`}
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white underline underline-offset-2 decoration-stone-300 dark:decoration-stone-600 max-w-full min-w-0"
                  title={src.title}
                >
                  <span className="truncate">{src.title || hostname}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* Interrupted Partial Response Notice Banner */}
      {!isUser && !isStreaming && isInterrupted && (
        <div
          role="status"
          className="mt-2 p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-100"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="leading-snug">
              {errorNotice || 'Response was interrupted before finishing. Your partial text has been preserved.'}
            </span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1 transition cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* ChatGPT-Style Clickable PDF & Excel Direct Download Links */}
      {shouldShowDownloadLinks && (
        <div className="pt-2.5 min-w-0 max-w-full">
          <div className="m2-download-card rounded-xl border border-[#bfd0e6] dark:border-[#2e3e57] bg-[#edf3fb]/85 dark:bg-[#172030]/90 px-3 sm:px-3.5 py-2.5 flex flex-col gap-2 min-w-0 max-w-full overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-wide text-stone-600 dark:text-stone-300 min-w-0">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Download className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400 shrink-0" />
                <span className="truncate">Direct Device Download</span>
              </span>
              <span className="text-[10px] font-normal text-stone-500 dark:text-stone-400 shrink-0">
                Tap format to save
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => handleTriggerFileDownload('pdf')}
                className="m2-skin-card inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0f1622] border border-[#bfd0e6] dark:border-[#30425c] hover:border-sky-500 dark:hover:border-sky-400 text-sky-700 dark:text-sky-300 text-xs font-semibold transition cursor-pointer shadow-2xs max-w-full min-w-0 overflow-hidden"
                title={`Download ${exportFileBase}.pdf`}
              >
                <FileText className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="inline-flex items-baseline min-w-0 max-w-full underline underline-offset-2">
                  <span className="truncate">{exportFileBase}</span>
                  <span className="shrink-0">.pdf</span>
                </span>
                {downloadedFormat === 'pdf' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-3 h-3 opacity-75 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleTriggerFileDownload('excel')}
                className="m2-skin-card inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0f1622] border border-[#bfd0e6] dark:border-[#30425c] hover:border-emerald-500 dark:hover:border-emerald-400 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition cursor-pointer shadow-2xs max-w-full min-w-0 overflow-hidden"
                title={`Download ${exportFileBase}.xlsx`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="inline-flex items-baseline min-w-0 max-w-full underline underline-offset-2">
                  <span className="truncate">{exportFileBase}</span>
                  <span className="shrink-0">.xlsx</span>
                </span>
                {downloadedFormat === 'excel' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-3 h-3 opacity-75 shrink-0" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ChatGPT-Style Action Bar under Assistant Responses */}
      {!isUser && !isStreaming && (
        <div className="pt-1.5 flex items-center gap-1 text-stone-500 dark:text-stone-400 text-xs">
          <button
            type="button"
            onClick={handleCopyFullResponse}
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100 transition cursor-pointer inline-flex items-center gap-1 text-[11px]"
            title="Copy"
          >
            {copiedResponse ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          {onSpeak && (
            <button
              type="button"
              onClick={onSpeak}
              className={`p-1.5 rounded-lg transition cursor-pointer inline-flex items-center gap-1 text-[11px] ${
                isSpeaking
                  ? 'text-stone-900 dark:text-white bg-stone-200 dark:bg-stone-700 font-medium'
                  : 'hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
              title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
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

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100 transition cursor-pointer"
              title="Regenerate response"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setFeedback(feedback === 'liked' ? null : 'liked')}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              feedback === 'liked'
                ? 'text-stone-900 dark:text-white bg-stone-100 dark:bg-stone-800'
                : 'hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
            title="Good response"
          >
            <ThumbsUp className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setFeedback(feedback === 'disliked' ? null : 'disliked')}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              feedback === 'disliked'
                ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                : 'hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
            title="Bad response"
          >
            <ThumbsDown className="w-3.5 h-3.5" />
          </button>

          {onSendToDevEnv && (
            <button
              type="button"
              onClick={() => onSendToDevEnv(safeContent, 'markdown', 'Chat Plan / Result')}
              className="m2-dev-env-btn ml-1 px-2.5 py-1 rounded-lg bg-[#e6edf7] dark:bg-[#1e2736] hover:bg-[#d7e3f3] dark:hover:bg-[#273347] border border-[#bfd0e6] dark:border-[#2e3e57] text-stone-900 dark:text-stone-100 transition cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-bold"
              title="Send this response to Development Environment"
            >
              <Hammer className="w-3.5 h-3.5 shrink-0" />
              <span>Send to Dev Env</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const MessageRenderer = React.memo(MessageRendererComponent);

/**
 * Formats Markdown paragraphs, headings, lists, bold, italic, strikethrough, inline code, and tables
 */
const MarkdownTableView: React.FC<{
  rawTable: string;
  isUser: boolean;
  onExpand?: (type: 'table' | 'json', content: string, title: string) => void;
  onDownloadFormat?: (format: 'pdf' | 'excel') => void;
}> = ({ rawTable, isUser, onExpand, onDownloadFormat }) => {
  const tableLines = rawTable
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|') && l.endsWith('|'));

  if (tableLines.length < 2) return null;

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
    <div className="my-3 space-y-1.5 min-w-0 max-w-full">
      <div className="flex justify-end items-center text-[11px] text-stone-500 dark:text-stone-400">
        {onExpand && (
          <button
            type="button"
            onClick={() => onExpand('table', rawTable, 'Table View')}
            className="hover:text-stone-900 dark:hover:text-stone-100 inline-flex items-center gap-1 text-[11px] cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Expand</span>
          </button>
        )}
      </div>
      <div className="m2-prose-table overflow-x-auto border border-stone-200 dark:border-stone-800 rounded-xl">
        <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-800 text-sm">
          <thead className="bg-stone-50 dark:bg-stone-900/70 font-semibold text-stone-900 dark:text-stone-100">
            <tr>
              {headerCols.map((col, cIdx) => (
                <th key={cIdx} className="px-3.5 py-2 text-left font-semibold text-xs">
                  {renderInlineMarkdown(col, isUser, onDownloadFormat)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200/80 dark:divide-stone-800/80 bg-white dark:bg-[#212121]">
            {bodyRows.map((r, rIdx) => (
              <tr key={rIdx} className="hover:bg-stone-50/70 dark:hover:bg-stone-800/40">
                {r.map((cell, cellIdx) => (
                  <td key={cellIdx} className="px-3.5 py-2 text-stone-900 dark:text-stone-100 font-medium text-xs sm:text-sm">
                    {renderInlineMarkdown(cell, isUser, onDownloadFormat)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const FormattedText: React.FC<{
  text: string;
  isUser: boolean;
  onExpand?: (type: 'table' | 'json', content: string, title: string) => void;
  onDownloadFormat?: (format: 'pdf' | 'excel') => void;
}> = ({ text, isUser, onExpand, onDownloadFormat }) => {
  // Split mixed prose and contiguous markdown tables so headings/summaries stay visible alongside tables
  if (text.includes('|') && text.includes('\n|') && text.includes('---')) {
    const rawLines = text.split('\n');
    const segments: Array<{ kind: 'prose' | 'table'; lines: string[] }> = [];
    let i = 0;

    while (i < rawLines.length) {
      const currTrim = rawLines[i].trim();
      const nextTrim = (rawLines[i + 1] || '').trim();
      const isTableStart =
        currTrim.startsWith('|') &&
        currTrim.endsWith('|') &&
        nextTrim.startsWith('|') &&
        nextTrim.includes('---');

      if (isTableStart) {
        const tblLines: string[] = [];
        while (i < rawLines.length) {
          const t = rawLines[i].trim();
          if (t.startsWith('|') && t.endsWith('|')) {
            tblLines.push(t);
            i += 1;
          } else {
            break;
          }
        }
        segments.push({ kind: 'table', lines: tblLines });
      } else {
        const lastSeg = segments[segments.length - 1];
        if (lastSeg && lastSeg.kind === 'prose') {
          lastSeg.lines.push(rawLines[i]);
        } else {
          segments.push({ kind: 'prose', lines: [rawLines[i]] });
        }
        i += 1;
      }
    }

    if (segments.some((s) => s.kind === 'table')) {
      return (
        <div className="space-y-2">
          {segments.map((seg, segIdx) =>
            seg.kind === 'table' ? (
              <MarkdownTableView
                key={`tbl-${segIdx}`}
                rawTable={seg.lines.join('\n')}
                isUser={isUser}
                onExpand={onExpand}
                onDownloadFormat={onDownloadFormat}
              />
            ) : (
              <FormattedText
                key={`prose-${segIdx}`}
                text={seg.lines.join('\n')}
                isUser={isUser}
                onExpand={onExpand}
                onDownloadFormat={onDownloadFormat}
              />
            )
          )}
        </div>
      );
    }
  }

  const lines = text.split('\n');
  const textColor = 'text-stone-950 dark:text-white font-semibold';
  const headingColor = 'text-stone-950 dark:text-white font-bold';

  return (
    <div className={`space-y-2 leading-[1.7] text-[15.5px] min-w-0 max-w-full break-words [overflow-wrap:anywhere] ${textColor}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
          return <hr key={idx} className="my-3 border-stone-200 dark:border-stone-800" />;
        }

        if (trimmed.startsWith('#### ')) {
          return (
            <h4 key={idx} className={`text-[15px] ${headingColor} pt-2`}>
              {renderInlineMarkdown(trimmed.replace(/^####\s+/, ''), isUser, onDownloadFormat)}
            </h4>
          );
        }

        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={idx} className={`text-base ${headingColor} pt-2.5 pb-0.5`}>
              {renderInlineMarkdown(trimmed.replace(/^###\s+/, ''), isUser, onDownloadFormat)}
            </h3>
          );
        }

        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={idx} className={`text-lg ${headingColor} pt-3 pb-0.5`}>
              {renderInlineMarkdown(trimmed.replace(/^##\s+/, ''), isUser, onDownloadFormat)}
            </h2>
          );
        }

        if (trimmed.startsWith('# ')) {
          return (
            <h1 key={idx} className={`text-xl font-bold ${headingColor} pt-3 pb-1`}>
              {renderInlineMarkdown(trimmed.replace(/^#\s+/, ''), isUser, onDownloadFormat)}
            </h1>
          );
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const leadingSpaces = line.length - line.trimStart().length;
          const indentClass = leadingSpaces >= 2 ? 'pl-6' : 'pl-2';
          return (
            <div key={idx} className={`flex items-start gap-2.5 ${indentClass}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-stone-500 dark:bg-stone-400 mt-2.5 shrink-0" />
              <div className="flex-1">
                {renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''), isUser, onDownloadFormat)}
              </div>
            </div>
          );
        }

        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="font-semibold shrink-0 text-stone-700 dark:text-stone-300">
                {numMatch[1]}.
              </span>
              <div className="flex-1">
                {renderInlineMarkdown(numMatch[2], isUser, onDownloadFormat)}
              </div>
            </div>
          );
        }

        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="rounded-xl bg-stone-100/80 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/70 px-4 py-2.5 text-stone-700 dark:text-stone-300 italic"
            >
              {renderInlineMarkdown(trimmed.replace(/^>\s+/, ''), isUser, onDownloadFormat)}
            </blockquote>
          );
        }

        return (
          <p key={idx}>
            {renderInlineMarkdown(trimmed, isUser, onDownloadFormat)}
          </p>
        );
      })}
    </div>
  );
};

/**
 * Handles inline bold italic (***text***), bold (**text**), italic (*text*), strikethrough (~~text~~), code (`code`),
 * and clickable markdown links including direct PDF/Excel download triggers.
 */
function renderInlineMarkdown(
  str: string,
  _isUser: boolean,
  onDownloadFormat?: (format: 'pdf' | 'excel') => void
): React.ReactNode {
  const parts = str.split(
    /(\[[^\]]+\]\([^)]+\)|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|`[^`]+`|~~[^~]+~~|\*[^*\n]+\*|https?:\/\/[^\s<>"'`]+)/g
  );

  return parts.map((part, i) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      const lowerCombined = `${label} ${href}`.toLowerCase();
      const isSyntheticDownload = /^(?:sandbox:|m2-download:|attachment:)/i.test(href);
      const inferredFormat: 'pdf' | 'excel' | null =
        isSyntheticDownload || /\.(pdf|xlsx?)(?:$|\?)/i.test(href)
          ? /xlsx?|excel|spreadsheet/i.test(lowerCombined)
            ? 'excel'
            : 'pdf'
          : null;

      if (onDownloadFormat && isSyntheticDownload && inferredFormat) {
        return (
          <button
            key={i}
            type="button"
            onClick={() => onDownloadFormat(inferredFormat)}
            className="inline-flex items-center gap-1 max-w-full min-w-0 text-left text-sky-700 dark:text-sky-400 underline underline-offset-2 font-semibold hover:opacity-80 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{label}</span>
          </button>
        );
      }

      try {
        const parsedUrl = new URL(href);
        if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
          return (
            <a
              key={i}
              href={parsedUrl.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline max-w-full break-words [overflow-wrap:anywhere] text-sky-700 dark:text-sky-400 underline underline-offset-2 hover:opacity-80"
            >
              {label}
            </a>
          );
        }
      } catch {
        // Ignore unsafe/non-http schemes
      }
      return label;
    }

    if (/^https?:\/\/[^\s<>"'`]+$/i.test(part)) {
      const cleanedRaw = part.replace(/[),.;:!?]+$/, '');
      const trailingPunct = part.slice(cleanedRaw.length);
      try {
        const parsedRawUrl = new URL(cleanedRaw);
        if (parsedRawUrl.protocol === 'http:' || parsedRawUrl.protocol === 'https:') {
          return (
            <React.Fragment key={i}>
              <a
                href={parsedRawUrl.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline max-w-full break-all [overflow-wrap:anywhere] text-sky-700 dark:text-sky-400 underline underline-offset-2 hover:opacity-80"
              >
                {cleanedRaw}
              </a>
              {trailingPunct}
            </React.Fragment>
          );
        }
      } catch {
        // Ignore malformed raw URL
      }
    }

    if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
      return (
        <strong key={i} className="font-semibold italic text-stone-950 dark:text-white">
          {part.slice(3, -3)}
        </strong>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-stone-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <del key={i} className="line-through text-stone-500 dark:text-stone-400">
          {part.slice(2, -2)}
        </del>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md font-mono text-[13px] bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-200/80 dark:border-stone-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
