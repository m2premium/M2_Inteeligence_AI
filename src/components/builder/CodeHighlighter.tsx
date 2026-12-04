/**
 * M2 Intelligence AI — Deterministic Syntax Highlighter & Line-Numbered Editor
 * Zero external runtime dependencies, zero HTML string injection, pixel-aligned monospace editing.
 */

import React, { useMemo, useRef } from 'react';
import type { EditorDiagnostic } from '../../core/builder/EditorWorkspaceStore.js';

interface TokenSegment {
  text: string;
  className: string;
}

const TS_KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'const', 'let', 'var', 'function', 'return',
  'if', 'else', 'for', 'while', 'switch', 'case', 'break', 'continue', 'try', 'catch',
  'finally', 'throw', 'new', 'class', 'extends', 'implements', 'interface', 'type',
  'async', 'await', 'true', 'false', 'null', 'undefined', 'void', 'public', 'private',
  'protected', 'readonly', 'enum', 'in', 'of', 'typeof', 'instanceof',
]);

function tokenizeLine(line: string, language: string): TokenSegment[] {
  if (!line) return [{ text: ' ', className: '' }];
  const lang = (language || 'text').toLowerCase();

  // Comments
  const trimmed = line.trimStart();
  if (
    (['typescript', 'tsx', 'javascript', 'css', 'kotlin', 'swift', 'dart'].includes(lang) && trimmed.startsWith('//')) ||
    (['python', 'shell', 'yaml'].includes(lang) && trimmed.startsWith('#'))
  ) {
    return [{ text: line, className: 'text-stone-500 italic' }];
  }

  if (lang === 'markdown') {
    if (/^#{1,6}\s/.test(trimmed)) return [{ text: line, className: 'text-sky-300 font-bold' }];
    if (/^[-*+]\s/.test(trimmed)) return [{ text: line, className: 'text-emerald-300' }];
    return [{ text: line, className: 'text-stone-200' }];
  }

  if (lang === 'json') {
    const out: TokenSegment[] = [];
    const regex = /("(?:\\.|[^"\\])*")\s*(:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(line)) !== null) {
      if (m.index > last) {
        out.push({ text: line.slice(last, m.index), className: 'text-stone-400' });
      }
      if (m[1] && m[2]) {
        out.push({ text: m[1], className: 'text-sky-300' });
        out.push({ text: m[2], className: 'text-stone-400' });
      } else if (m[3]) {
        out.push({ text: m[3], className: 'text-emerald-300' });
      } else if (m[4]) {
        out.push({ text: m[4], className: 'text-amber-300 font-semibold' });
      } else if (m[5]) {
        out.push({ text: m[5], className: 'text-violet-300' });
      }
      last = regex.lastIndex;
    }
    if (last < line.length) {
      out.push({ text: line.slice(last), className: 'text-stone-400' });
    }
    return out;
  }

  if (lang === 'html') {
    const out: TokenSegment[] = [];
    const regex = /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z0-9-]+)|(\s[a-zA-Z0-9:-]+)(=)("[^"]*"|'[^']*')|(\/?>)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(line)) !== null) {
      if (m.index > last) {
        out.push({ text: line.slice(last, m.index), className: 'text-stone-200' });
      }
      if (m[1]) {
        out.push({ text: m[1], className: 'text-stone-500 italic' });
      } else if (m[2]) {
        out.push({ text: m[2], className: 'text-sky-300 font-semibold' });
      } else if (m[3]) {
        out.push({ text: m[3], className: 'text-amber-200' });
        out.push({ text: m[4], className: 'text-stone-400' });
        out.push({ text: m[5], className: 'text-emerald-300' });
      } else if (m[6]) {
        out.push({ text: m[6], className: 'text-sky-300' });
      }
      last = regex.lastIndex;
    }
    if (last < line.length) {
      out.push({ text: line.slice(last), className: 'text-stone-200' });
    }
    return out;
  }

  // Generic TS/JS/CMD/Code tokenizer
  const out: TokenSegment[] = [];
  const regex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\/\/.*$)|\b([a-zA-Z_$][a-zA-Z0-9_$]*)\b|(\b\d+(?:\.\d+)?\b)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(line)) !== null) {
    if (m.index > last) {
      out.push({ text: line.slice(last, m.index), className: 'text-stone-300' });
    }
    if (m[1]) {
      out.push({ text: m[1], className: 'text-emerald-300' });
    } else if (m[2]) {
      out.push({ text: m[2], className: 'text-stone-500 italic' });
    } else if (m[3]) {
      if (TS_KEYWORDS.has(m[3])) {
        out.push({ text: m[3], className: 'text-sky-300 font-semibold' });
      } else if (/^[A-Z][a-zA-Z0-9_]*$/.test(m[3])) {
        out.push({ text: m[3], className: 'text-amber-200' });
      } else {
        out.push({ text: m[3], className: 'text-stone-100' });
      }
    } else if (m[4]) {
      out.push({ text: m[4], className: 'text-violet-300' });
    }
    last = regex.lastIndex;
  }
  if (last < line.length) {
    out.push({ text: line.slice(last), className: 'text-stone-300' });
  }
  return out;
}

export interface SyntaxHighlightedEditorProps {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  language: string;
  placeholder?: string;
  errorLine?: number;
  diagnostics?: EditorDiagnostic[];
  minHeightClass?: string;
  ariaLabel?: string;
}

export const SyntaxHighlightedEditor: React.FC<SyntaxHighlightedEditorProps> = ({
  id,
  value,
  onChange,
  language,
  placeholder,
  errorLine,
  diagnostics = [],
  minHeightClass = 'h-72 sm:h-80',
  ariaLabel,
}) => {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lines = useMemo(() => (value || '').split('\n'), [value]);
  const errorLineSet = useMemo(() => {
    const s = new Set<number>();
    if (errorLine && errorLine > 0) s.add(errorLine);
    for (const d of diagnostics) {
      if (d.line > 0) s.add(d.line);
    }
    return s;
  }, [errorLine, diagnostics]);

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div
      className={`relative flex w-full overflow-hidden rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-stone-950 font-mono text-xs ${minHeightClass}`}
    >
      {/* Line Numbers Gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-10 sm:w-12 shrink-0 select-none overflow-hidden bg-[#0c111b] border-r border-stone-800/80 py-3 text-right pr-2 text-[11px] leading-5 text-stone-500"
      >
        {lines.map((_, idx) => {
          const ln = idx + 1;
          const hasErr = errorLineSet.has(ln);
          return (
            <div
              key={ln}
              className={
                hasErr
                  ? 'text-rose-400 font-bold bg-rose-950/60 -mr-2 pr-2'
                  : undefined
              }
            >
              {ln}
            </div>
          );
        })}
      </div>

      {/* Synchronized Highlight Layer + Editable Textarea */}
      <div className="relative flex-1 min-w-0 h-full overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 p-3 overflow-hidden whitespace-pre font-mono text-xs leading-5"
        >
          {lines.map((line, idx) => {
            const ln = idx + 1;
            const hasErr = errorLineSet.has(ln);
            const segments = tokenizeLine(line, language);
            return (
              <div
                key={ln}
                className={hasErr ? 'bg-rose-950/45 -mx-3 px-3' : undefined}
              >
                {segments.map((seg, sIdx) => (
                  <span key={sIdx} className={seg.className}>
                    {seg.text}
                  </span>
                ))}
              </div>
            );
          })}
        </pre>

        <textarea
          ref={textareaRef}
          id={id}
          aria-label={ariaLabel}
          spellCheck={false}
          wrap="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="relative z-10 w-full h-full resize-none bg-transparent text-transparent caret-white selection:bg-sky-500/35 p-3 font-mono text-xs leading-5 whitespace-pre overflow-auto focus:outline-hidden placeholder:text-stone-600"
        />
      </div>
    </div>
  );
};
