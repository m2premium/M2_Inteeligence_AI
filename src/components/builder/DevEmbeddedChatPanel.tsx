/**
 * M2 Intelligence AI — Unified Embedded Dev Chat Panel
 * Shares the exact same live conversation stream, MessageRenderer, and streaming
 * engine controls as the main app chat — keeping users synced inside the
 * Development Environment (and Gemini-style Full-Screen Preview) without
 * kicking them back out on every message.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import type { ChatMessage } from '../../core/contracts/layers.js';
import { MessageRenderer } from '../MessageRenderer.js';

interface DevEmbeddedChatPanelProps {
  messages: readonly ChatMessage[];
  chatTitle: string;
  projectName?: string;
  isProcessing?: boolean;
  pipelineProgressText?: string | null;
  theme?: 'dark' | 'auto';
  onSendMessage?: (text: string) => void;
  onStop?: () => void;
  onBackToChat?: () => void;
  onRegenerateMessage?: (msg: ChatMessage) => void;
  onUseCodeInDev?: (code: string, language: string) => void;
}

const STARTER_CHIPS = [
  'Analyze my current app files and suggest improvements',
  'Fix any layout or responsiveness issues in the preview',
  'Help me add a clean feature step by step',
];

export const DevEmbeddedChatPanel: React.FC<DevEmbeddedChatPanelProps> = ({
  messages,
  chatTitle,
  projectName,
  isProcessing = false,
  pipelineProgressText = null,
  theme = 'dark',
  onSendMessage,
  onStop,
  onBackToChat,
  onRegenerateMessage,
  onUseCodeInDev,
}) => {
  const [draft, setDraft] = useState('');
  const [isCompact, setIsCompact] = useState(true);
  const [showJumpBottom, setShowJumpBottom] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const isNearBottomRef = useRef(true);

  const isDark = theme === 'dark';
  const showCompact = isCompact && draft.trim().length === 0 && !isProcessing;

  const scrollToBottom = (smooth = false) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
    isNearBottomRef.current = true;
    setShowJumpBottom(false);
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      scrollToBottom(false);
    }
  }, [messages, isProcessing]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [draft, showCompact]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance < 120;
    isNearBottomRef.current = nearBottom;
    setShowJumpBottom(!nearBottom && el.scrollHeight > el.clientHeight + 80);
  };

  const submitPrompt = (raw: string) => {
    const text = raw.trim();
    if (!text || !onSendMessage || isProcessing) return;
    isNearBottomRef.current = true;
    onSendMessage(text);
    setDraft('');
    setIsCompact(true);
    textareaRef.current?.blur();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPrompt(draft);
  };

  const expandComposerAndFocus = () => {
    setIsCompact(false);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const hasStreamingMessage = messages.some((m) => m.metadata?.streaming === true);

  return (
    <div className="h-full flex flex-col min-h-0 relative">
      {/* Sync Header Bar */}
      <div
        className={`flex items-center justify-between gap-2 pb-2.5 mb-2 border-b shrink-0 ${
          isDark ? 'border-white/10' : 'border-[#bfd0e6] dark:border-[#2a384d]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 shrink-0" title="Synced live with main chat" />
          <div className="min-w-0">
            <div className={`text-xs font-bold truncate flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-stone-950 dark:text-white'}`}>
              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-sky-500" />
              <span className="truncate">{chatTitle || 'Main Chat'}</span>
            </div>
            {projectName && (
              <div className={`text-[10px] truncate ${isDark ? 'text-stone-400' : 'text-stone-500 dark:text-stone-400'}`}>
                Synced with {projectName}
              </div>
            )}
          </div>
        </div>

        {onBackToChat && (
          <button
            type="button"
            id="btn-dev-chat-open-full"
            onClick={onBackToChat}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition ${
              isDark
                ? 'bg-white text-stone-950 hover:bg-stone-200'
                : 'bg-stone-950 text-white dark:bg-white dark:text-stone-950 hover:opacity-90'
            }`}
          >
            <ArrowLeft className="w-3 h-3 shrink-0" />
            <span>Back to Chat</span>
          </button>
        )}
      </div>

      {/* Scrollable Live Message Stream */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1 pb-2"
      >
        {messages.length === 0 ? (
          <div className="py-6 px-3 flex flex-col items-center justify-center text-center gap-3">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                isDark ? 'bg-sky-500/15 text-sky-300' : 'bg-sky-100 dark:bg-sky-900/35 text-sky-600 dark:text-sky-300'
              }`}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-sm">
              <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-stone-900 dark:text-white'}`}>
                Live Chat Synced with App
              </div>
              <div className={`text-[11px] ${isDark ? 'text-stone-400' : 'text-stone-500 dark:text-stone-400'}`}>
                Anything you ask here runs on the same live M2 chat engine and stays synced when you go back.
              </div>
            </div>
            {onSendMessage && (
              <div className="flex flex-wrap justify-center gap-1.5 max-w-md pt-1">
                {STARTER_CHIPS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitPrompt(prompt)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium border cursor-pointer transition ${
                      isDark
                        ? 'bg-white/5 border-white/15 text-stone-200 hover:bg-white/10'
                        : 'bg-white dark:bg-[#1a2230] border-[#bfd0e6] dark:border-[#2a384d] text-stone-800 dark:text-stone-200 hover:border-sky-400'
                    }`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isStreaming = Boolean(msg.metadata?.streaming);
            return (
              <div
                key={msg.id}
                className={`rounded-2xl px-3.5 py-2.5 text-xs ${
                  isUser
                    ? isDark
                      ? 'bg-sky-600/25 border border-sky-500/35 text-sky-50 ml-6 sm:ml-12'
                      : 'bg-[#d8e6f8] dark:bg-[#1f324d] border border-[#bfd0e6] dark:border-[#324c70] text-stone-950 dark:text-white ml-6 sm:ml-12'
                    : isDark
                    ? 'bg-white/5 border border-white/10 text-stone-100 mr-2 sm:mr-6'
                    : 'bg-white dark:bg-[#19202d] border border-[#d6e1f0] dark:border-[#263449] text-stone-900 dark:text-stone-100 mr-2 sm:mr-6'
                }`}
              >
                <div
                  className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${
                    isDark ? 'text-stone-400' : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {isUser ? 'You' : 'M2 Intelligence AI'}
                </div>
                <MessageRenderer
                  content={msg.content || (isStreaming ? 'Thinking...' : '')}
                  thinkingContent={msg.metadata?.thinkingContent}
                  sources={msg.metadata?.groundingSources}
                  toolSteps={msg.metadata?.toolSteps}
                  reasoningProfile={msg.metadata?.reasoningProfile}
                  isThinking={Boolean(msg.metadata?.isThinking)}
                  isUser={isUser}
                  isStreaming={isStreaming}
                  isInterrupted={Boolean(msg.metadata?.interrupted)}
                  errorNotice={msg.metadata?.errorNotice}
                  onRetry={
                    !isUser && onRegenerateMessage ? () => onRegenerateMessage(msg) : undefined
                  }
                  onOpenInAppBuilder={onUseCodeInDev}
                  onSendToDevEnv={
                    onUseCodeInDev
                      ? (content, language) => onUseCodeInDev(content, language || 'cmd')
                      : undefined
                  }
                />
              </div>
            );
          })
        )}

        {isProcessing && !hasStreamingMessage && (
          <div
            className={`px-3.5 py-2.5 rounded-2xl text-xs flex items-center gap-2 mr-6 ${
              isDark
                ? 'bg-white/5 border border-white/10 text-sky-200'
                : 'bg-white dark:bg-[#19202d] border border-[#d6e1f0] dark:border-[#263449] text-sky-700 dark:text-sky-300'
            }`}
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span className="truncate">{pipelineProgressText || 'M2 Intelligence AI is responding...'}</span>
          </div>
        )}
      </div>

      {/* Scroll-to-bottom button */}
      {showJumpBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          aria-label="Scroll to latest message"
          className={`absolute right-2 bottom-16 z-10 w-8 h-8 rounded-full shadow-lg flex items-center justify-center cursor-pointer transition ${
            isDark
              ? 'bg-stone-900 border border-white/20 text-white hover:bg-stone-800'
              : 'bg-white dark:bg-[#1e2736] border border-[#bfd0e6] dark:border-[#32435c] text-stone-900 dark:text-white'
          }`}
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Compact-by-default Live Composer (matches main app chat behavior) */}
      {onSendMessage && (
        <div className="pt-2 shrink-0 flex justify-center">
          <form
            ref={formRef}
            onSubmit={handleFormSubmit}
            data-dev-composer-mode={showCompact ? 'compact' : 'expanded'}
            className={`transition-all duration-200 border ${
              isDark
                ? 'bg-[#0b1120] border-white/20 focus-within:border-sky-400'
                : 'bg-white dark:bg-[#18202c] border-[#bfd0e6] dark:border-[#2e3e57] focus-within:border-sky-500'
            } ${
              showCompact
                ? 'w-fit min-w-[230px] max-w-full rounded-full px-3 py-1.5 shadow-sm flex items-center gap-2'
                : 'w-full rounded-2xl px-3 py-2 flex flex-col gap-1.5 shadow-md'
            }`}
          >
            {showCompact ? (
              <>
                <button
                  type="button"
                  id="btn-dev-chat-expand-composer"
                  onClick={expandComposerAndFocus}
                  className={`flex-1 min-w-0 text-left text-xs font-bold truncate cursor-text ${
                    isDark ? 'text-stone-200' : 'text-stone-900 dark:text-white'
                  }`}
                >
                  Message M2 Intelligence AI...
                </button>
                <button
                  type="button"
                  onClick={expandComposerAndFocus}
                  aria-label="Open message composer"
                  className="w-7 h-7 rounded-full bg-sky-600 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <textarea
                  ref={textareaRef}
                  id="input-dev-chat-prompt"
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={(e) => {
                    const related = e.relatedTarget as Node | null;
                    if (related && formRef.current?.contains(related)) return;
                    window.setTimeout(() => {
                      if (
                        document.activeElement !== textareaRef.current &&
                        !formRef.current?.contains(document.activeElement)
                      ) {
                        setIsCompact(true);
                      }
                    }, 120);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      submitPrompt(draft);
                    }
                  }}
                  placeholder="Ask M2 Intelligence AI (stays synced with main chat)..."
                  disabled={isProcessing}
                  className={`w-full bg-transparent text-xs font-medium leading-relaxed resize-none focus:outline-hidden max-h-[140px] ${
                    isDark
                      ? 'text-white placeholder:text-stone-400'
                      : 'text-stone-950 dark:text-white placeholder:text-stone-500'
                  }`}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] truncate ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                    {isProcessing
                      ? pipelineProgressText || 'Generating...'
                      : 'Enter to send · Shift+Enter for new line'}
                  </span>
                  {isProcessing && onStop ? (
                    <button
                      type="button"
                      id="btn-dev-chat-stop"
                      onClick={onStop}
                      className="px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      id="btn-dev-chat-send"
                      disabled={!draft.trim()}
                      className="px-3 py-1 rounded-full bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
