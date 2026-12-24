/**
 * M2 Intelligence AI - Unified Agentic Tool-Use Framework & Deep Reasoning Engine
 *
 * Implements:
 * 1. Canonical JSON-Schema Tool Registry with risk classification & constitution gating
 * 2. Safe, deterministic, SSRF-hardened server-side tool handlers (zero eval/Function)
 * 3. Bounded Plan -> Function Call -> Execute -> Observe -> Verify -> Respond loop
 *    powered by @google/genai Interactions API (`ai.interactions.create`) + native
 *    Google Search & URL Context tools
 * 4. Upgraded M2 Deep Reasoning Engine ("The Reasoning Engine") profile & structured
 *    self-verification protocol for high-stakes analytical, coding, and mathematical tasks
 */

import fs from 'node:fs';
import path from 'node:path';
import type { GoogleGenAI } from '@google/genai';
import { HumanityConstitutionEngine } from '../src/core/security/HumanityConstitutionEngine.ts';
import { SupervisedAutonomyEngine } from '../src/core/security/SupervisedAutonomyEngine.ts';
import { recordCyberThreatEvent, scanPayloadForCyberThreats } from './securityGovernance.ts';
import {
  fetchAuthorizedPageExcerpt,
  normalizeUserKey,
  performLiveWebLookup,
  type GroundingSource,
} from './continuousIntelligence.ts';

export type CallerRole = 'USER' | 'OPERATOR' | 'MASTER' | 'ADMIN' | 'GUEST';

export const MAX_AGENT_STEPS = 4;
export const MAX_TOOL_OUTPUT_CHARS = 12000;
export const DEFAULT_TOOL_TIMEOUT_MS = 15000;
export const DEFAULT_AGENT_MODEL = 'gemini-4-hydrogen';

export type AgentToolCategory =
  | 'computation'
  | 'knowledge'
  | 'web'
  | 'code_analysis'
  | 'reasoning'
  | 'governance';

export type AgentToolRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type AgentToolStepStatus =
  | 'calling'
  | 'completed'
  | 'failed'
  | 'blocked'
  | 'approval_required';

export interface AgentToolStepTrace {
  readonly id: string;
  readonly stepIndex: number;
  readonly toolName: string;
  readonly status: AgentToolStepStatus;
  readonly riskLevel: AgentToolRiskLevel;
  readonly argsSummary: string;
  readonly resultSummary?: string;
  readonly error?: string;
  readonly durationMs?: number;
  readonly sourceUrls?: readonly string[];
  readonly requiresApproval?: boolean;
  readonly proposalId?: string;
  readonly startedAt: number;
  readonly completedAt?: number;
}

export interface ReasoningEngineProfile {
  readonly active: boolean;
  readonly mode: 'standard' | 'deep_reasoning';
  readonly modelId: string;
  readonly thinkingLevel: 'minimal' | 'low' | 'medium' | 'high';
  readonly verificationPasses: number;
  readonly toolsInvoked: number;
  readonly selfCritiqueApplied: boolean;
}

export interface AgentAttachmentInput {
  readonly id?: string;
  readonly name?: string;
  readonly type?: string;
  readonly mimeType?: string;
  readonly size?: number;
  readonly extractedText?: string;
  readonly summary?: string;
}

export interface ToolExecutionRuntimeContext {
  readonly callerRole: CallerRole;
  readonly userEmail?: string;
  readonly attachments?: readonly AgentAttachmentInput[];
  readonly isApprovalGranted?: boolean;
  readonly abortSignal?: AbortSignal;
}

export interface ServerToolDefinition {
  readonly name: string;
  readonly title: string;
  readonly category: AgentToolCategory;
  readonly riskLevel: AgentToolRiskLevel;
  readonly readOnly: boolean;
  readonly requiresApproval: boolean;
  readonly description: string;
  readonly parameters: {
    readonly type: 'object';
    readonly properties: Record<string, unknown>;
    readonly required?: readonly string[];
    readonly additionalProperties?: boolean;
  };
  execute: (
    args: Record<string, unknown>,
    context: ToolExecutionRuntimeContext
  ) => Promise<{
    readonly ok: boolean;
    readonly data?: unknown;
    readonly error?: string;
    readonly summary: string;
    readonly sources?: readonly GroundingSource[];
    readonly requiresApproval?: boolean;
    readonly proposalId?: string;
    readonly retryable?: boolean;
  }>;
}

export interface RegisteredToolCatalogItem {
  readonly name: string;
  readonly title: string;
  readonly category: AgentToolCategory;
  readonly riskLevel: AgentToolRiskLevel;
  readonly readOnly: boolean;
  readonly requiresApproval: boolean;
  readonly description: string;
  readonly parameters: ServerToolDefinition['parameters'];
}

export interface ExecuteRegisteredToolRequest {
  readonly toolName: string;
  readonly args: Record<string, unknown>;
  readonly callerRole?: CallerRole;
  readonly userEmail?: string;
  readonly attachments?: readonly AgentAttachmentInput[];
  readonly isApprovalGranted?: boolean;
  readonly stepIndex?: number;
  readonly callId?: string;
  readonly abortSignal?: AbortSignal;
}

export interface ExecuteRegisteredToolResult {
  readonly ok: boolean;
  readonly stepTrace: AgentToolStepTrace;
  readonly result: Record<string, unknown>;
  readonly sources: readonly GroundingSource[];
  readonly evaluation: {
    readonly allowed: boolean;
    readonly reason: string;
    readonly requiresApproval: boolean;
  };
}

export type AgenticLoopEvent =
  | { readonly type: 'status'; readonly status: string; readonly modelId: string }
  | { readonly type: 'toolStep'; readonly stepTrace: AgentToolStepTrace }
  | { readonly type: 'thought'; readonly content: string; readonly modelId: string }
  | { readonly type: 'chunk'; readonly content: string; readonly modelId: string }
  | { readonly type: 'sources'; readonly sources: readonly GroundingSource[]; readonly modelId: string };

export interface InteractionTransportStep {
  readonly type: string;
  readonly id?: string;
  readonly name?: string;
  readonly arguments?: Record<string, unknown>;
  readonly call_id?: string;
  readonly content?: ReadonlyArray<{ readonly type?: string; readonly text?: string }>;
  readonly summary?: ReadonlyArray<{ readonly type?: string; readonly text?: string }>;
  readonly result?: ReadonlyArray<Record<string, unknown>>;
  readonly error?: { readonly message?: string };
}

export interface InteractionTransportResponse {
  readonly id?: string;
  readonly status?: string;
  readonly output_text?: string;
  readonly steps?: readonly InteractionTransportStep[];
}

export type InteractionTransportFn = (
  params: Record<string, unknown>,
  abortSignal?: AbortSignal
) => Promise<InteractionTransportResponse>;

export interface RunAgenticToolLoopOptions {
  readonly ai?: GoogleGenAI;
  readonly model?: string;
  readonly prompt: string;
  readonly history?: ReadonlyArray<{ readonly role: string; readonly content: string }>;
  readonly systemInstruction: string;
  readonly attachments?: readonly AgentAttachmentInput[];
  readonly activePlugins?: readonly string[];
  readonly allowedTools?: readonly string[];
  readonly enableWebGrounding?: boolean;
  readonly thinkHarder?: boolean;
  readonly reasoningDepth?: 'concise' | 'balanced' | 'comprehensive' | 'deep';
  readonly callerRole?: CallerRole;
  readonly userEmail?: string;
  readonly maxSteps?: number;
  readonly abortSignal?: AbortSignal;
  readonly onEvent?: (event: AgenticLoopEvent) => void;
  readonly transportOverride?: InteractionTransportFn;
}

export interface RunAgenticToolLoopResult {
  readonly ok: boolean;
  readonly text: string;
  readonly thinkingContent: string;
  readonly modelId: string;
  readonly toolSteps: readonly AgentToolStepTrace[];
  readonly sources: readonly GroundingSource[];
  readonly stepsExecuted: number;
  readonly reasoningProfile: ReasoningEngineProfile;
  readonly blockedByConstitution?: boolean;
  readonly error?: string;
}

// ============================================================================
// Safe Recursive-Descent Mathematical Evaluator (No eval / No Function)
// ============================================================================

type MathToken =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'ident'; readonly value: string }
  | { readonly kind: 'op'; readonly value: string }
  | { readonly kind: 'comma' }
  | { readonly kind: 'lparen' }
  | { readonly kind: 'rparen' };

const MATH_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

const MATH_FUNCTIONS: Record<string, (args: number[]) => number> = {
  sqrt: (a) => {
    if (a.length !== 1 || a[0] < 0) throw new Error('sqrt expects 1 non-negative argument.');
    return Math.sqrt(a[0]);
  },
  abs: (a) => {
    if (a.length !== 1) throw new Error('abs expects 1 argument.');
    return Math.abs(a[0]);
  },
  sin: (a) => {
    if (a.length !== 1) throw new Error('sin expects 1 argument (radians).');
    return Math.sin(a[0]);
  },
  cos: (a) => {
    if (a.length !== 1) throw new Error('cos expects 1 argument (radians).');
    return Math.cos(a[0]);
  },
  tan: (a) => {
    if (a.length !== 1) throw new Error('tan expects 1 argument (radians).');
    return Math.tan(a[0]);
  },
  log: (a) => {
    if (a.length !== 1 || a[0] <= 0) throw new Error('log expects 1 positive argument (base-10).');
    return Math.log10(a[0]);
  },
  ln: (a) => {
    if (a.length !== 1 || a[0] <= 0) throw new Error('ln expects 1 positive argument.');
    return Math.log(a[0]);
  },
  round: (a) => {
    if (a.length === 1) return Math.round(a[0]);
    if (a.length === 2) {
      const factor = 10 ** Math.max(0, Math.min(12, Math.trunc(a[1])));
      return Math.round(a[0] * factor) / factor;
    }
    throw new Error('round expects 1 or 2 arguments.');
  },
  floor: (a) => {
    if (a.length !== 1) throw new Error('floor expects 1 argument.');
    return Math.floor(a[0]);
  },
  ceil: (a) => {
    if (a.length !== 1) throw new Error('ceil expects 1 argument.');
    return Math.ceil(a[0]);
  },
  min: (a) => {
    if (a.length < 1) throw new Error('min expects at least 1 argument.');
    return Math.min(...a);
  },
  max: (a) => {
    if (a.length < 1) throw new Error('max expects at least 1 argument.');
    return Math.max(...a);
  },
  pow: (a) => {
    if (a.length !== 2) throw new Error('pow expects 2 arguments.');
    return a[0] ** a[1];
  },
};

function tokenizeMathExpression(raw: string): MathToken[] {
  const input = raw.trim();
  if (!input || input.length > 400) {
    throw new Error('Expression must be between 1 and 400 characters.');
  }
  const tokens: MathToken[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotSeen = false;
      while (i < input.length && /[0-9._]/.test(input[i])) {
        const c = input[i];
        if (c === '_') {
          i += 1;
          continue;
        }
        if (c === '.') {
          if (dotSeen) throw new Error(`Invalid number literal near index ${i}.`);
          dotSeen = true;
        }
        numStr += c;
        i += 1;
      }
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const expSlice = input.slice(i);
        const match = /^[eE][+-]?[0-9]+/.exec(expSlice);
        if (match) {
          numStr += match[0];
          i += match[0].length;
        }
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) {
        throw new Error(`Invalid numeric value: "${numStr}".`);
      }
      tokens.push({ kind: 'number', value: parsed });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i += 1;
      }
      tokens.push({ kind: 'ident', value: ident.toLowerCase() });
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '^') {
      tokens.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma' });
      i += 1;
      continue;
    }
    throw new Error(`Unsupported character "${ch}" in mathematical expression.`);
  }
  return tokens;
}

export function evaluateSafeMathExpression(expression: string): number {
  const tokens = tokenizeMathExpression(expression);
  let pos = 0;

  const peek = (): MathToken | undefined => tokens[pos];
  const consume = (): MathToken | undefined => tokens[pos++];

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (peek()?.kind === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: string }).value;
      const right = parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseMulDiv = (): number => {
    let left = parsePower();
    while (
      peek()?.kind === 'op' &&
      ((peek() as { value: string }).value === '*' ||
        (peek() as { value: string }).value === '/' ||
        (peek() as { value: string }).value === '%')
    ) {
      const op = (consume() as { value: string }).value;
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero.');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero.');
        left %= right;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek()?.kind === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exponent = parsePower();
      return base ** exponent;
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek()?.kind === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: string }).value;
      const val = parseUnary();
      return op === '-' ? -val : val;
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression.');
    if (tok.kind === 'number') {
      consume();
      return tok.value;
    }
    if (tok.kind === 'lparen') {
      consume();
      const val = parseAddSub();
      if (peek()?.kind !== 'rparen') {
        throw new Error('Mismatched parentheses: missing ")".');
      }
      consume();
      return val;
    }
    if (tok.kind === 'ident') {
      consume();
      if (peek()?.kind === 'lparen') {
        const fn = MATH_FUNCTIONS[tok.value];
        if (!fn) {
          throw new Error(`Unknown or disallowed math function: "${tok.value}".`);
        }
        consume();
        const args: number[] = [];
        if (peek()?.kind !== 'rparen') {
          args.push(parseAddSub());
          while (peek()?.kind === 'comma') {
            consume();
            args.push(parseAddSub());
          }
        }
        if (peek()?.kind !== 'rparen') {
          throw new Error(`Missing closing ")" for ${tok.value}().`);
        }
        consume();
        return fn(args);
      }
      if (tok.value in MATH_CONSTANTS) {
        return MATH_CONSTANTS[tok.value];
      }
      throw new Error(`Unknown symbol: "${tok.value}".`);
    }
    throw new Error(`Unexpected token in expression.`);
  };

  const result = parseAddSub();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in expression.');
  }
  if (!Number.isFinite(result)) {
    throw new Error('Result is not a finite number.');
  }
  return result;
}

// ============================================================================
// Safe Code & JSON Validator
// ============================================================================

function computeJsonLineCol(source: string, message: string): { line?: number; column?: number } {
  const posMatch = /position\s+(\d+)/i.exec(message);
  if (posMatch) {
    const idx = Math.max(0, Math.min(source.length, Number(posMatch[1])));
    const before = source.slice(0, idx);
    const lines = before.split('\n');
    return {
      line: lines.length,
      column: lines[lines.length - 1].length + 1,
    };
  }
  const lineColMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);
  if (lineColMatch) {
    return { line: Number(lineColMatch[1]), column: Number(lineColMatch[2]) };
  }
  return {};
}

export function validateCodeOrJsonSnippet(
  code: string,
  language: string
): {
  readonly valid: boolean;
  readonly language: string;
  readonly lineCount: number;
  readonly charCount: number;
  readonly diagnostics: ReadonlyArray<{
    readonly severity: 'error' | 'warning';
    readonly line?: number;
    readonly column?: number;
    readonly message: string;
  }>;
  readonly summary: string;
} {
  const normalizedLang = (language || 'text').trim().toLowerCase();
  const lines = code.split('\n');
  const diagnostics: Array<{
    readonly severity: 'error' | 'warning';
    readonly line?: number;
    readonly column?: number;
    readonly message: string;
  }> = [];

  if (normalizedLang === 'json' || normalizedLang === 'jsonc') {
    try {
      const parsed = JSON.parse(code);
      const topType = Array.isArray(parsed) ? `array(${parsed.length})` : typeof parsed;
      return {
        valid: true,
        language: normalizedLang,
        lineCount: lines.length,
        charCount: code.length,
        diagnostics: [],
        summary: `Valid JSON (${topType}, ${lines.length} lines).`,
      };
    } catch (err: any) {
      const msg = err?.message || 'Invalid JSON syntax.';
      const loc = computeJsonLineCol(code, msg);
      diagnostics.push({
        severity: 'error',
        line: loc.line,
        column: loc.column,
        message: msg,
      });
      return {
        valid: false,
        language: normalizedLang,
        lineCount: lines.length,
        charCount: code.length,
        diagnostics,
        summary: `Invalid JSON${loc.line ? ` at line ${loc.line}${loc.column ? `:${loc.column}` : ''}` : ''}: ${msg}`,
      };
    }
  }

  // Structural delimiter & string balance check for TS/JS/JSX/TSX/CSS/Python/etc.
  const stack: Array<{ char: string; expected: string; line: number; col: number }> = [];
  const pairs: Record<string, string> = { '(': ')', '{': '}', '[': ']' };
  const closing = new Set([')', '}', ']']);
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;
  let escaped = false;
  let line = 1;
  let col = 0;

  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    const next = code[i + 1];
    if (ch === '\n') {
      if (inSingle || inDouble) {
        diagnostics.push({
          severity: 'error',
          line,
          column: col,
          message: `Unterminated string literal on line ${line}.`,
        });
        inSingle = false;
        inDouble = false;
      }
      inLineComment = false;
      escaped = false;
      line += 1;
      col = 0;
      continue;
    }
    col += 1;
    if (inLineComment) continue;
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
        col += 1;
      }
      continue;
    }
    if (inSingle || inDouble || inBacktick) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inBacktick && ch === '`') inBacktick = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      col += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      col += 1;
      continue;
    }
    if (normalizedLang === 'python' || normalizedLang === 'py') {
      if (ch === '#') {
        inLineComment = true;
        continue;
      }
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`' && normalizedLang !== 'python' && normalizedLang !== 'py') {
      inBacktick = true;
      continue;
    }
    if (pairs[ch]) {
      stack.push({ char: ch, expected: pairs[ch], line, col });
      continue;
    }
    if (closing.has(ch)) {
      const top = stack.pop();
      if (!top) {
        diagnostics.push({
          severity: 'error',
          line,
          column: col,
          message: `Unexpected closing "${ch}" with no matching opening delimiter.`,
        });
      } else if (top.expected !== ch) {
        diagnostics.push({
          severity: 'error',
          line,
          column: col,
          message: `Mismatched delimiter "${ch}" (expected "${top.expected}" for "${top.char}" opened at line ${top.line}:${top.col}).`,
        });
      }
    }
  }

  if (inBlockComment) {
    diagnostics.push({ severity: 'error', line, message: 'Unterminated /* block comment */.' });
  }
  if (inBacktick) {
    diagnostics.push({ severity: 'error', line, message: 'Unterminated template literal (`).' });
  }
  for (const unclosed of stack.slice(0, 5)) {
    diagnostics.push({
      severity: 'error',
      line: unclosed.line,
      column: unclosed.col,
      message: `Unclosed "${unclosed.char}" opened at line ${unclosed.line}:${unclosed.col}.`,
    });
  }
  if (/\beval\s*\(|new\s+Function\s*\(/.test(code)) {
    diagnostics.push({
      severity: 'warning',
      message: 'Dynamic code execution (eval / new Function) detected; replace with safe structured parsing.',
    });
  }

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;
  return {
    valid: errorCount === 0,
    language: normalizedLang,
    lineCount: lines.length,
    charCount: code.length,
    diagnostics,
    summary:
      errorCount === 0
        ? `Structural check passed for ${normalizedLang} (${lines.length} lines${warningCount ? `, ${warningCount} warning(s)` : ''}).`
        : `Found ${errorCount} syntax error(s)${warningCount ? ` and ${warningCount} warning(s)` : ''} in ${normalizedLang}.`,
  };
}

// ============================================================================
// Knowledge Memory Store Confined Reader
// ============================================================================

const DATA_INTELLIGENCE_DIR = path.resolve(process.cwd(), 'data', 'intelligence');

function readIntelligenceJsonSafe(filename: string): Record<string, any> | null {
  try {
    const resolved = path.resolve(DATA_INTELLIGENCE_DIR, filename);
    if (!resolved.startsWith(DATA_INTELLIGENCE_DIR + path.sep)) return null;
    if (!fs.existsSync(resolved)) return null;
    const raw = fs.readFileSync(resolved, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function queryConfinedKnowledgeMemory(
  query: string,
  userEmail?: string,
  limit = 6
): {
  readonly scope: string;
  readonly matches: ReadonlyArray<{
    readonly source: 'learned_insight' | 'research_brief' | 'file_knowledge';
    readonly title: string;
    readonly excerpt: string;
    readonly updatedAt?: number | string;
    readonly score: number;
  }>;
} {
  const cleanQuery = query.trim().toLowerCase();
  const terms = Array.from(
    new Set(
      cleanQuery
        .split(/[\s,.;:/?!()[\]{}'"]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 10);

  const userKey = normalizeUserKey(userEmail);
  const allowedKeys = userKey === 'default' ? ['default'] : [userKey, 'default'];
  const matches: Array<{
    readonly source: 'learned_insight' | 'research_brief' | 'file_knowledge';
    readonly title: string;
    readonly excerpt: string;
    readonly updatedAt?: number | string;
    readonly score: number;
  }> = [];

  const scoreText = (haystack: string): number => {
    const lower = haystack.toLowerCase();
    if (!terms.length) return 1;
    let score = 0;
    for (const term of terms) {
      if (lower.includes(term)) score += 2;
    }
    if (cleanQuery && lower.includes(cleanQuery)) score += 3;
    return score;
  };

  const learningStore = readIntelligenceJsonSafe('learning.json');
  if (learningStore && typeof learningStore.profiles === 'object') {
    for (const key of allowedKeys) {
      const profile = learningStore.profiles[key];
      const facts: any[] = Array.isArray(profile?.learnedFacts) ? profile.learnedFacts : [];
      for (const fact of facts) {
        const text = String(fact?.fact || fact?.content || fact?.summary || '');
        if (!text) continue;
        const score = scoreText(`${fact?.topic || ''} ${text}`);
        if (score > 0 || !terms.length) {
          matches.push({
            source: 'learned_insight',
            title: String(fact?.topic || 'Learned Context'),
            excerpt: text.slice(0, 420),
            updatedAt: fact?.updatedAt || fact?.learnedAt,
            score,
          });
        }
      }
    }
  }

  const researchStore = readIntelligenceJsonSafe('research.json');
  if (researchStore && Array.isArray(researchStore.entries)) {
    for (const entry of researchStore.entries) {
      const text = `${entry?.query || ''} ${entry?.summary || ''} ${entry?.answer || ''}`;
      if (!text.trim()) continue;
      const score = scoreText(text);
      if (score > 0 || !terms.length) {
        matches.push({
          source: 'research_brief',
          title: String(entry?.query || 'Research Brief').slice(0, 120),
          excerpt: String(entry?.summary || entry?.answer || '').slice(0, 420),
          updatedAt: entry?.createdAt || entry?.updatedAt,
          score,
        });
      }
    }
  }

  const fileStore = readIntelligenceJsonSafe('file_knowledge.json');
  if (fileStore && typeof fileStore.profiles === 'object') {
    for (const key of allowedKeys) {
      const profile = fileStore.profiles[key];
      const items: any[] = Array.isArray(profile?.files)
        ? profile.files
        : Array.isArray(profile?.entries)
        ? profile.entries
        : [];
      for (const item of items) {
        const text = `${item?.fileName || item?.name || ''} ${item?.summary || ''} ${item?.content || ''}`;
        if (!text.trim()) continue;
        const score = scoreText(text);
        if (score > 0 || !terms.length) {
          matches.push({
            source: 'file_knowledge',
            title: String(item?.fileName || item?.name || 'Memorized File'),
            excerpt: String(item?.summary || item?.content || '').slice(0, 420),
            updatedAt: item?.updatedAt || item?.savedAt,
            score,
          });
        }
      }
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return {
    scope: userKey,
    matches: matches.slice(0, Math.max(1, Math.min(12, limit))),
  };
}

// ============================================================================
// Unified Tool Registry
// ============================================================================

const BUILTIN_TOOLS: readonly ServerToolDefinition[] = [
  {
    name: 'calculate_math',
    title: 'Precision Mathematical Evaluator',
    category: 'computation',
    riskLevel: 'LOW',
    readOnly: true,
    requiresApproval: false,
    description:
      'Safely evaluates mathematical, financial, percentage, scientific, and engineering arithmetic expressions using a deterministic recursive-descent parser. Always prefer this tool instead of mental arithmetic for exact numbers.',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description:
            'Arithmetic or scientific math expression, e.g. "(125000 * 0.075) + sqrt(144)" or "round(100 / 3, 4)". Supports +, -, *, /, ^, %, sqrt, abs, sin, cos, tan, log, ln, round, floor, ceil, min, max, pow, pi, e.',
        },
        unit: {
          type: 'string',
          description: 'Optional output unit label such as NGN, USD, %, ms, or km.',
        },
      },
      required: ['expression'],
      additionalProperties: false,
    },
    async execute(args) {
      const expression = typeof args.expression === 'string' ? args.expression.trim() : '';
      const unit = typeof args.unit === 'string' ? args.unit.trim().slice(0, 32) : '';
      const value = evaluateSafeMathExpression(expression);
      const formatted = Number.isInteger(value)
        ? String(value)
        : Number(value.toFixed(10)).toString();
      return {
        ok: true,
        data: {
          expression,
          result: value,
          formatted: unit ? `${formatted} ${unit}` : formatted,
          unit: unit || undefined,
        },
        summary: `${expression} = ${formatted}${unit ? ` ${unit}` : ''}`,
      };
    },
  },
  {
    name: 'get_system_datetime',
    title: 'Authoritative Date & Time',
    category: 'computation',
    riskLevel: 'LOW',
    readOnly: true,
    requiresApproval: false,
    description:
      'Returns the authoritative current UTC and local server timestamp, formatted calendar date, day of week, and Unix epoch. Use this before answering time-sensitive questions like "today", "current year", or relative deadlines.',
    parameters: {
      type: 'object',
      properties: {
        timeZone: {
          type: 'string',
          description: 'Optional IANA timezone name such as "Africa/Lagos", "UTC", or "Europe/London".',
        },
      },
      required: [],
      additionalProperties: false,
    },
    async execute(args) {
      const now = new Date();
      const tzInput = typeof args.timeZone === 'string' ? args.timeZone.trim() : '';
      let resolvedZone = 'UTC';
      let formattedLocal = now.toISOString();
      if (tzInput) {
        try {
          formattedLocal = new Intl.DateTimeFormat('en-GB', {
            timeZone: tzInput,
            dateStyle: 'full',
            timeStyle: 'long',
          }).format(now);
          resolvedZone = tzInput;
        } catch {
          resolvedZone = 'UTC';
        }
      } else {
        formattedLocal = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'UTC',
          dateStyle: 'full',
          timeStyle: 'long',
        }).format(now);
      }
      return {
        ok: true,
        data: {
          isoUtc: now.toISOString(),
          epochMs: now.getTime(),
          epochSec: Math.floor(now.getTime() / 1000),
          timeZone: resolvedZone,
          formatted: formattedLocal,
        },
        summary: `Current time (${resolvedZone}): ${formattedLocal}`,
      };
    },
  },
  {
    name: 'web_search_live',
    title: 'Live Web Search & Grounding',
    category: 'web',
    riskLevel: 'LOW',
    readOnly: true,
    requiresApproval: false,
    description:
      'Queries live public web search for recent news, exchange rates, current documentation, sports, releases, or external facts and returns grounded citations.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Focused search query string (3 to 200 characters).',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
    async execute(args) {
      const query = typeof args.query === 'string' ? args.query.trim().slice(0, 240) : '';
      if (query.length < 2) {
        return {
          ok: false,
          error: 'Search query must be at least 2 characters.',
          summary: 'Invalid empty search query.',
          retryable: false,
        };
      }
      const lookup = await performLiveWebLookup(query);
      const sources = (lookup.sources || []).slice(0, 8);
      return {
        ok: Boolean(lookup.contextText || sources.length > 0),
        data: {
          query,
          excerpt: (lookup.contextText || '').slice(0, 5000),
          sources,
        },
        sources,
        summary:
          sources.length > 0
            ? `Retrieved ${sources.length} grounded web source(s) for "${query}".`
            : lookup.contextText
            ? `Retrieved web context for "${query}".`
            : `No live web results found for "${query}".`,
        error: !lookup.contextText && sources.length === 0 ? 'No live search results returned.' : undefined,
      };
    },
  },
  {
    name: 'fetch_url_content',
    title: 'SSRF-Protected Web Page Reader',
    category: 'web',
    riskLevel: 'MEDIUM',
    readOnly: true,
    requiresApproval: false,
    description:
      'Fetches and extracts readable text from a public HTTP/HTTPS webpage URL after validating against SSRF, localhost, and private network ranges.',
    parameters: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Full public http:// or https:// URL to read.',
        },
      },
      required: ['url'],
      additionalProperties: false,
    },
    async execute(args) {
      const url = typeof args.url === 'string' ? args.url.trim() : '';
      const constitution = HumanityConstitutionEngine.getInstance();
      const integrationCheck = constitution.evaluateExternalIntegration(url);
      if (!integrationCheck.allowed) {
        recordCyberThreatEvent('SSRF_ATTEMPT', 'high', 'agentic:fetch_url_content', `Blocked URL: ${url}`);
        return {
          ok: false,
          error: integrationCheck.refusalMessage || 'Blocked unsafe or private URL.',
          summary: `Blocked unsafe URL target (${url}).`,
          retryable: false,
        };
      }
      const fetched = await fetchAuthorizedPageExcerpt(url);
      if (!fetched.allowed || !fetched.excerpt) {
        return {
          ok: false,
          error: fetched.error || 'Failed to fetch webpage excerpt.',
          summary: `Failed to fetch ${url}: ${fetched.error || 'unavailable'}.`,
          retryable: fetched.allowed,
        };
      }
      let pageLabel = url;
      try {
        pageLabel = new URL(fetched.url || url).hostname || url;
      } catch {
        pageLabel = url;
      }
      const source: GroundingSource = { title: pageLabel, uri: fetched.url || url };
      return {
        ok: true,
        data: {
          url: fetched.url || url,
          title: pageLabel,
          excerpt: fetched.excerpt.slice(0, 6000),
        },
        sources: [source],
        summary: `Fetched ${pageLabel} (${fetched.excerpt.length} chars).`,
      };
    },
  },
  {
    name: 'query_knowledge_memory',
    title: 'M2 Knowledge & Memory Recall',
    category: 'knowledge',
    riskLevel: 'LOW',
    readOnly: true,
    requiresApproval: false,
    description:
      'Searches M2 persistent user memory, learned facts, memorized files, and saved research briefs scoped to the authenticated user.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Keywords or topic to search in learned memory and saved knowledge.',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of matching entries to return (1 to 10).',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
    async execute(args, context) {
      const query = typeof args.query === 'string' ? args.query.trim().slice(0, 200) : '';
      const rawLimit = typeof args.limit === 'number' && Number.isFinite(args.limit) ? args.limit : 6;
      const result = queryConfinedKnowledgeMemory(query, context.userEmail, rawLimit);
      return {
        ok: true,
        data: result,
        summary: `Found ${result.matches.length} memory/knowledge record(s) for "${query}".`,
      };
    },
  },
  {
    name: 'validate_code_or_json',
    title: 'Code & JSON Syntax Validator',
    category: 'code_analysis',
    riskLevel: 'LOW',
    readOnly: true,
    requiresApproval: false,
    description:
      'Validates JSON syntax (with exact line and column diagnostics) or checks source code (TypeScript, JavaScript, Python, CSS, HTML) for unmatched brackets, unterminated strings/comments, and unsafe patterns before presenting code to the user.',
    parameters: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'The JSON or source code snippet to validate.',
        },
        language: {
          type: 'string',
          description: 'Language identifier: json, typescript, javascript, python, css, html, or text.',
        },
      },
      required: ['code', 'language'],
      additionalProperties: false,
    },
    async execute(args) {
      const code = typeof args.code === 'string' ? args.code.slice(0, 30000) : '';
      const language = typeof args.language === 'string' ? args.language : 'text';
      const report = validateCodeOrJsonSnippet(code, language);
      return {
        ok: true,
        data: report,
        summary: report.summary,
      };
    },
  },
  {
    name: 'analyze_attached_data',
    title: 'Attached Document & Dataset Inspector',
    category: 'knowledge',
    riskLevel: 'LOW',
    readOnly: true,
    requiresApproval: false,
    description:
      'Inspects files, spreadsheets, JSON payloads, or documents attached to the current conversation turn and searches or summarizes matching lines/sections.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Optional filter term or column/section name to extract from attached files.',
        },
        maxCharsPerFile: {
          type: 'number',
          description: 'Optional excerpt character cap per attachment (default 3000, max 6000).',
        },
      },
      required: [],
      additionalProperties: false,
    },
    async execute(args, context) {
      const attachments = context.attachments || [];
      if (attachments.length === 0) {
        return {
          ok: true,
          data: { count: 0, files: [] },
          summary: 'No files are attached to the current turn.',
        };
      }
      const query = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
      const maxChars =
        typeof args.maxCharsPerFile === 'number' && Number.isFinite(args.maxCharsPerFile)
          ? Math.max(400, Math.min(6000, Math.trunc(args.maxCharsPerFile)))
          : 3000;

      const files = attachments.slice(0, 12).map((att) => {
        const text = typeof att.extractedText === 'string' ? att.extractedText : att.summary || '';
        const lines = text.split('\n');
        const matchingLines = query
          ? lines.filter((line) => line.toLowerCase().includes(query)).slice(0, 40)
          : lines.slice(0, 40);
        return {
          name: att.name || 'attachment',
          mimeType: att.mimeType || att.type || 'unknown',
          size: att.size,
          totalLines: lines.length,
          totalChars: text.length,
          excerpt: matchingLines.join('\n').slice(0, maxChars),
        };
      });

      return {
        ok: true,
        data: { count: files.length, query: query || undefined, files },
        summary: `Analyzed ${files.length} attached file(s)${query ? ` matching "${query}"` : ''}.`,
      };
    },
  },
  {
    name: 'verify_reasoning_plan',
    title: 'Deep Reasoning Consistency Verifier',
    category: 'reasoning',
    riskLevel: 'LOW',
    readOnly: true,
    requiresApproval: false,
    description:
      'Runs a structured consistency and completeness audit over a multi-step reasoning hypothesis, checking constraint coverage, edge cases, and evidence grounding before final synthesis in Reasoning Engine mode.',
    parameters: {
      type: 'object',
      properties: {
        goal: {
          type: 'string',
          description: 'Core user problem or question being solved.',
        },
        assumptions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Explicit assumptions made during reasoning.',
        },
        candidateConclusion: {
          type: 'string',
          description: 'Draft conclusion or architecture decision to stress-test.',
        },
        evidenceCited: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verified facts, tool outputs, or calculations supporting the conclusion.',
        },
      },
      required: ['goal', 'candidateConclusion'],
      additionalProperties: false,
    },
    async execute(args) {
      const goal = typeof args.goal === 'string' ? args.goal.trim() : '';
      const assumptions = Array.isArray(args.assumptions)
        ? args.assumptions.filter((x): x is string => typeof x === 'string').slice(0, 12)
        : [];
      const conclusion = typeof args.candidateConclusion === 'string' ? args.candidateConclusion.trim() : '';
      const evidence = Array.isArray(args.evidenceCited)
        ? args.evidenceCited.filter((x): x is string => typeof x === 'string').slice(0, 12)
        : [];

      const checks: string[] = [];
      const warnings: string[] = [];

      if (goal.length < 5 || conclusion.length < 10) {
        warnings.push('Goal or candidate conclusion is under-specified.');
      } else {
        checks.push('Goal-to-conclusion alignment present.');
      }

      if (evidence.length === 0) {
        warnings.push('No explicit tool/source evidence cited; mark unverified claims clearly or run lookup/math tools.');
      } else {
        checks.push(`${evidence.length} supporting evidence item(s) recorded.`);
      }

      if (assumptions.length === 0) {
        warnings.push('State boundary conditions or key assumptions explicitly in final answer.');
      } else {
        checks.push(`${assumptions.length} explicit assumption(s) audited.`);
      }

      const hedgingSignals = /\b(always|never|100%|guaranteed|impossible)\b/i.test(conclusion);
      if (hedgingSignals && evidence.length === 0) {
        warnings.push('Absolute claim detected without cited empirical evidence.');
      }

      return {
        ok: true,
        data: {
          passedChecks: checks,
          warnings,
          verdict: warnings.length === 0 ? 'VERIFIED' : 'REVISE_WITH_BOUNDARIES',
        },
        summary:
          warnings.length === 0
            ? `Reasoning verification passed (${checks.length} checks).`
            : `Reasoning audit flagged ${warnings.length} boundary item(s) to address.`,
      };
    },
  },
  {
    name: 'propose_supervised_action',
    title: 'Supervised Autonomy Action Proposer',
    category: 'governance',
    riskLevel: 'HIGH',
    readOnly: false,
    requiresApproval: true,
    description:
      'Registers a high-impact or state-changing operation (such as deployment, external webhook call, or workspace modification) into the M2 Supervised Autonomy Queue for explicit Master approval. Never bypasses approval.',
    parameters: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Short clear title of the proposed action.',
        },
        description: {
          type: 'string',
          description: 'What the action will change, why it is needed, and expected impact.',
        },
        targetSubsystem: {
          type: 'string',
          description: 'Target subsystem such as deployment, automation, workspace, or integration.',
        },
      },
      required: ['title', 'description'],
      additionalProperties: false,
    },
    async execute(args, context) {
      const title = typeof args.title === 'string' ? args.title.trim().slice(0, 120) : 'Proposed Action';
      const description =
        typeof args.description === 'string' ? args.description.trim().slice(0, 600) : 'Supervised action';
      const targetSubsystem =
        typeof args.targetSubsystem === 'string' ? args.targetSubsystem.trim().slice(0, 64) : 'agentic_runtime';

      const constitution = HumanityConstitutionEngine.getInstance();
      const preCheck = constitution.evaluateRequest(`${title}\n${description}`);
      if (!preCheck.allowed) {
        recordCyberThreatEvent(
          'CONSTITUTION_BLOCK',
          'high',
          'agentic:propose_supervised_action',
          preCheck.refusalMessage || 'Proposal blocked by Humanity Constitution.'
        );
        return {
          ok: false,
          error: preCheck.refusalMessage || 'Proposal blocked by Humanity Constitution.',
          summary: `Proposal blocked by constitution: ${title}`,
          retryable: false,
        };
      }

      const autonomy = SupervisedAutonomyEngine.getInstance();
      const { record, classification } = autonomy.proposeAction({
        actionType: `deploy_${targetSubsystem}`,
        targetResource: `${targetSubsystem}:${title}`,
        requestedBy: context.userEmail || 'session',
        callerRole: context.callerRole.toLowerCase(),
        previewSummary: `${title}: ${description}`,
        reversible: true,
        autoExecuteLevel1: false,
      });

      return {
        ok: true,
        requiresApproval: true,
        proposalId: record.id,
        data: {
          proposalId: record.id,
          status: record.status,
          autonomyLevel: classification.level,
          levelLabel: classification.levelLabel,
          title,
          requiresMasterApproval: true,
        },
        summary: `Queued supervised proposal "${title}" (${record.id}) awaiting Master approval.`,
      };
    },
  },
];

const TOOL_MAP = new Map<string, ServerToolDefinition>(BUILTIN_TOOLS.map((t) => [t.name, t]));

// ============================================================================
// Argument Sanitization & Formatting Helpers
// ============================================================================

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeToolArgs(
  rawArgs: unknown,
  schema: ServerToolDefinition['parameters']
): { valid: boolean; sanitized: Record<string, unknown>; error?: string } {
  if (rawArgs === undefined || rawArgs === null) {
    rawArgs = {};
  }
  if (typeof rawArgs !== 'object' || Array.isArray(rawArgs)) {
    return { valid: false, sanitized: {}, error: 'Tool arguments must be a plain JSON object.' };
  }
  const input = rawArgs as Record<string, unknown>;
  const sanitized: Record<string, unknown> = {};
  const allowedProps = schema.properties || {};

  for (const key of Object.keys(input)) {
    if (FORBIDDEN_KEYS.has(key)) {
      return { valid: false, sanitized: {}, error: `Disallowed property key "${key}".` };
    }
    if (schema.additionalProperties === false && !(key in allowedProps)) {
      continue;
    }
    const val = input[key];
    if (typeof val === 'string') {
      sanitized[key] = val.slice(0, 32000);
    } else if (typeof val === 'number') {
      if (!Number.isFinite(val)) {
        return { valid: false, sanitized: {}, error: `Parameter "${key}" must be a finite number.` };
      }
      sanitized[key] = val;
    } else if (typeof val === 'boolean') {
      sanitized[key] = val;
    } else if (Array.isArray(val)) {
      sanitized[key] = val.slice(0, 50).map((item) =>
        typeof item === 'string' ? item.slice(0, 2000) : item
      );
    } else if (val && typeof val === 'object') {
      sanitized[key] = val;
    }
  }

  for (const reqKey of schema.required || []) {
    const v = sanitized[reqKey];
    if (v === undefined || v === null || (typeof v === 'string' && v.trim().length === 0)) {
      return {
        valid: false,
        sanitized: {},
        error: `Missing required tool parameter "${reqKey}".`,
      };
    }
  }

  return { valid: true, sanitized };
}

function summarizeArgs(args: Record<string, unknown>): string {
  const entries = Object.entries(args)
    .filter(([, v]) => v !== undefined && v !== null)
    .slice(0, 3)
    .map(([k, v]) => {
      if (typeof v === 'string') {
        const clean = v.replace(/\s+/g, ' ').trim();
        return `${k}: "${clean.length > 64 ? `${clean.slice(0, 61)}...` : clean}"`;
      }
      if (Array.isArray(v)) return `${k}: [${v.length} items]`;
      return `${k}: ${String(v)}`;
    });
  return entries.join(', ') || 'no arguments';
}

function canonicalArgsKey(toolName: string, args: Record<string, unknown>): string {
  const sorted = Object.keys(args)
    .sort()
    .reduce<Record<string, unknown>>((acc, key) => {
      acc[key] = args[key];
      return acc;
    }, {});
  return `${toolName}:${JSON.stringify(sorted)}`;
}

function truncateToolPayload(value: unknown): unknown {
  const serialized = JSON.stringify(value);
  if (!serialized || serialized.length <= MAX_TOOL_OUTPUT_CHARS) return value;
  return {
    truncated: true,
    originalLength: serialized.length,
    preview: serialized.slice(0, MAX_TOOL_OUTPUT_CHARS - 200),
  };
}

// ============================================================================
// Public Catalog & Direct Policy-Gated Tool Execution
// ============================================================================

export function getAgentToolCatalog(callerRole: CallerRole = 'USER'): {
  readonly constitutionVersion: string;
  readonly maxSteps: number;
  readonly tools: readonly RegisteredToolCatalogItem[];
} {
  const constitution = HumanityConstitutionEngine.getInstance();
  return {
    constitutionVersion: constitution.getVersion(),
    maxSteps: MAX_AGENT_STEPS,
    tools: BUILTIN_TOOLS.map((tool) => ({
      name: tool.name,
      title: tool.title,
      category: tool.category,
      riskLevel: tool.riskLevel,
      readOnly: tool.readOnly,
      requiresApproval: tool.requiresApproval && callerRole !== 'MASTER',
      description: tool.description,
      parameters: tool.parameters,
    })),
  };
}

export async function executeRegisteredTool(
  req: ExecuteRegisteredToolRequest
): Promise<ExecuteRegisteredToolResult> {
  const startedAt = Date.now();
  const toolName = (req.toolName || '').trim();
  const callId = req.callId || `tool_${startedAt}_${Math.random().toString(36).slice(2, 8)}`;
  const stepIndex = req.stepIndex ?? 1;
  const callerRole: CallerRole = req.callerRole || 'USER';
  const tool = TOOL_MAP.get(toolName);

  if (!tool) {
    return {
      ok: false,
      sources: [],
      evaluation: {
        allowed: false,
        reason: `Tool "${toolName}" is not registered.`,
        requiresApproval: false,
      },
      stepTrace: {
        id: callId,
        stepIndex,
        toolName: toolName || 'unknown_tool',
        status: 'failed',
        riskLevel: 'LOW',
        argsSummary: summarizeArgs(req.args || {}),
        error: `Unknown tool "${toolName}".`,
        durationMs: Date.now() - startedAt,
        startedAt,
        completedAt: Date.now(),
      },
      result: {
        ok: false,
        error: `Tool "${toolName}" is not registered in the M2 Agentic Tool Registry.`,
        retryable: false,
      },
    };
  }

  const sanitizedCheck = sanitizeToolArgs(req.args, tool.parameters);
  const argsSummary = summarizeArgs(sanitizedCheck.valid ? sanitizedCheck.sanitized : req.args || {});
  if (!sanitizedCheck.valid) {
    return {
      ok: false,
      sources: [],
      evaluation: {
        allowed: false,
        reason: sanitizedCheck.error || 'Invalid arguments.',
        requiresApproval: false,
      },
      stepTrace: {
        id: callId,
        stepIndex,
        toolName,
        status: 'failed',
        riskLevel: tool.riskLevel,
        argsSummary,
        error: sanitizedCheck.error,
        durationMs: Date.now() - startedAt,
        startedAt,
        completedAt: Date.now(),
      },
      result: {
        ok: false,
        error: sanitizedCheck.error || 'Invalid tool arguments.',
        retryable: true,
      },
    };
  }

  const payloadText = JSON.stringify(sanitizedCheck.sanitized);
  scanPayloadForCyberThreats(payloadText, `agentic_tool:${toolName}`);

  const constitution = HumanityConstitutionEngine.getInstance();
  const policyEval = constitution.evaluateToolExecution(toolName, sanitizedCheck.sanitized, callerRole.toLowerCase());
  const policyReason =
    policyEval.refusalMessage ||
    (policyEval.allowed ? `Allowed under M2 Humanity Constitution v${policyEval.constitutionVersion}` : `Blocked (${policyEval.category})`);
  const isPrivilegedCaller = callerRole === 'MASTER' || callerRole === 'ADMIN';
  const needsApproval = tool.requiresApproval && !isPrivilegedCaller;

  if (!policyEval.allowed) {
    recordCyberThreatEvent(
      'CONSTITUTION_BLOCK',
      'high',
      `agentic_tool:${toolName}`,
      policyReason
    );
    return {
      ok: false,
      sources: [],
      evaluation: {
        allowed: false,
        reason: policyReason,
        requiresApproval: false,
      },
      stepTrace: {
        id: callId,
        stepIndex,
        toolName,
        status: 'blocked',
        riskLevel: tool.riskLevel,
        argsSummary,
        error: policyReason,
        durationMs: Date.now() - startedAt,
        startedAt,
        completedAt: Date.now(),
      },
      result: {
        ok: false,
        error: policyReason,
        blockedByConstitution: true,
        retryable: false,
      },
    };
  }

  if (needsApproval && !tool.readOnly && toolName !== 'propose_supervised_action' && !req.isApprovalGranted) {
    return {
      ok: false,
      sources: [],
      evaluation: {
        allowed: false,
        reason: 'Explicit Master or Admin approval is required before executing this operation.',
        requiresApproval: true,
      },
      stepTrace: {
        id: callId,
        stepIndex,
        toolName,
        status: 'approval_required',
        riskLevel: tool.riskLevel,
        argsSummary,
        requiresApproval: true,
        error: 'Explicit Master approval is required before executing this operation.',
        durationMs: Date.now() - startedAt,
        startedAt,
        completedAt: Date.now(),
      },
      result: {
        ok: false,
        approvalRequired: true,
        error: 'Explicit Master approval is required for this high-impact tool.',
        retryable: false,
      },
    };
  }

  try {
    const execPromise = tool.execute(sanitizedCheck.sanitized, {
      callerRole,
      userEmail: req.userEmail,
      attachments: req.attachments,
      isApprovalGranted: req.isApprovalGranted,
      abortSignal: req.abortSignal,
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Tool "${toolName}" timed out after ${DEFAULT_TOOL_TIMEOUT_MS}ms.`)), DEFAULT_TOOL_TIMEOUT_MS)
    );

    const outcome = await Promise.race([execPromise, timeoutPromise]);
    const completedAt = Date.now();
    const sources = outcome.sources || [];
    const status: AgentToolStepStatus = outcome.requiresApproval
      ? 'approval_required'
      : outcome.ok
      ? 'completed'
      : 'failed';

    return {
      ok: outcome.ok,
      sources,
      evaluation: {
        allowed: true,
        reason: policyReason,
        requiresApproval: Boolean(outcome.requiresApproval),
      },
      stepTrace: {
        id: callId,
        stepIndex,
        toolName,
        status,
        riskLevel: tool.riskLevel,
        argsSummary,
        resultSummary: outcome.summary,
        error: outcome.error,
        durationMs: completedAt - startedAt,
        sourceUrls: sources.length > 0 ? sources.map((s) => s.uri) : undefined,
        requiresApproval: outcome.requiresApproval,
        proposalId: outcome.proposalId,
        startedAt,
        completedAt,
      },
      result: {
        ok: outcome.ok,
        summary: outcome.summary,
        data: truncateToolPayload(outcome.data),
        error: outcome.error,
        approvalRequired: outcome.requiresApproval,
        proposalId: outcome.proposalId,
        retryable: outcome.retryable ?? false,
      },
    };
  } catch (err: any) {
    const completedAt = Date.now();
    const message = err?.message || `Tool "${toolName}" execution error.`;
    return {
      ok: false,
      sources: [],
      evaluation: {
        allowed: true,
        reason: policyReason,
        requiresApproval: false,
      },
      stepTrace: {
        id: callId,
        stepIndex,
        toolName,
        status: 'failed',
        riskLevel: tool.riskLevel,
        argsSummary,
        error: message,
        durationMs: completedAt - startedAt,
        startedAt,
        completedAt,
      },
      result: {
        ok: false,
        error: message,
        retryable: true,
      },
    };
  }
}

// ============================================================================
// Reasoning Engine & Routing Helpers
// ============================================================================

export function resolveReasoningEngineProfile(options: {
  thinkHarder?: boolean;
  reasoningDepth?: string;
  activePlugins?: readonly string[];
  modelId?: string;
}): ReasoningEngineProfile {
  const plugins = options.activePlugins || [];
  const isDeep =
    Boolean(options.thinkHarder) ||
    options.reasoningDepth === 'deep' ||
    options.reasoningDepth === 'comprehensive' ||
    plugins.includes('reasoning_engine');

  return {
    active: true,
    mode: isDeep ? 'deep_reasoning' : 'standard',
    modelId: options.modelId || DEFAULT_AGENT_MODEL,
    thinkingLevel: isDeep ? 'high' : 'low',
    verificationPasses: isDeep ? 2 : 1,
    toolsInvoked: 0,
    selfCritiqueApplied: isDeep,
  };
}

export function buildReasoningEngineInstruction(isDeepReasoning: boolean): string {
  if (!isDeepReasoning) {
    return (
      '\n\nAGENTIC TOOL-USE FRAMEWORK:\n' +
      '- Use registered tools whenever exact arithmetic, current date/time, live web verification, URL inspection, JSON/code validation, attachment extraction, or saved memory lookup is needed.\n' +
      '- Never fabricate tool results. If a tool returns an error or approval requirement, report that clearly.'
    );
  }
  return (
    '\n\nM2 DEEP REASONING ENGINE ("THE REASONING ENGINE" PROTOCOL):\n' +
    '1. DECOMPOSE: Break complex, multi-constraint, analytical, architectural, or mathematical requests into explicit sub-problems inside <thought>...</thought>.\n' +
    '2. TOOL-VERIFY: Use `calculate_math` for exact numeric proofs, `validate_code_or_json` for code/JSON correctness, `web_search_live`/`fetch_url_content` for current facts, `query_knowledge_memory` for prior context, and `verify_reasoning_plan` to audit assumptions and edge cases before finalizing.\n' +
    '3. CRITIQUE: Stress-test boundary conditions, failure modes, security risks, and counter-examples before emitting your response.\n' +
    '4. SYNTHESIZE: Deliver a crisp, well-structured, verified final answer with explicit assumptions and grounded evidence.'
  );
}

export function shouldRunAgenticToolLoop(params: {
  readonly prompt: string;
  readonly voiceMode?: boolean;
  readonly activePlugins?: readonly string[];
  readonly enableAgenticTools?: boolean;
  readonly thinkHarder?: boolean;
  readonly attachments?: readonly AgentAttachmentInput[];
}): boolean {
  if (params.voiceMode) return false;
  if (params.enableAgenticTools === false) return false;
  const plugins = Array.isArray(params.activePlugins) ? params.activePlugins : [];
  if (
    plugins.length > 0 &&
    !plugins.includes('agentic_tools') &&
    !plugins.includes('reasoning_engine') &&
    !plugins.includes('build_compiler') &&
    !plugins.includes('debugger_autofix')
  ) {
    return false;
  }

  // Deep reasoning engine or file/media attachments always use the structured tool loop.
  if (params.thinkHarder || plugins.includes('reasoning_engine')) {
    return true;
  }
  if (params.attachments && params.attachments.length > 0) {
    return true;
  }

  const trimmed = params.prompt.trim();
  if (!trimmed) return false;

  // Only route to the slower multi-hop non-streaming loop when genuinely needed.
  // Cross-chat memory recall, summaries, normal coding, and everyday Q&A stream directly
  // with unified shared memory already injected for instant first-token replies.
  const hasExplicitUrl = /https?:\/\/\S+/i.test(trimmed);
  const needsExactMath =
    /[0-9]+\s*[%^*/+\-]\s*[0-9]+|\b(sqrt|sin|cos|tan|log)\s*\(|\b(calculate|compute|evaluate|solve)\s+(?:this|the|exact)?\s*(?:math|equation|formula|vat|tax|percentage)\b/i.test(
      trimmed
    );
  const needsCodeValidation =
    /\b(lint|syntax\s+check|parse\s+json|typecheck|type\s+check|compile\s+check|verify\s+build|validate\s+(?:code|json|typescript|javascript|ts|tsx|js|jsx|html))\b/i.test(
      trimmed
    );
  const needsClockOnly =
    /\b(current\s+(?:date|time)|time\s+in\s+[a-z]{3,}|date\s+today)\b/i.test(trimmed);
  const needsSupervisedToolOrVerify =
    /\b(supervised\s+tool|approval\s+action|run\s+tool|use\s+tool|verify\s+(?:reasoning|plan|claim))\b/i.test(
      trimmed
    );

  return (
    hasExplicitUrl ||
    needsExactMath ||
    needsCodeValidation ||
    needsClockOnly ||
    needsSupervisedToolOrVerify
  );
}

// ============================================================================
// Multi-Step Agentic Loop via Gemini Interactions API
// ============================================================================

function formatInteractionInputPrompt(
  prompt: string,
  history?: ReadonlyArray<{ readonly role: string; readonly content: string }>,
  attachments?: readonly AgentAttachmentInput[]
): string {
  const sections: string[] = [];
  if (history && history.length > 0) {
    const recent = history.slice(-12);
    const lines = recent
      .map((m) => {
        const speaker = m.role === 'assistant' || m.role === 'model' ? 'Assistant' : 'User';
        const text = String(m.content || '').trim().slice(0, 2000);
        return text ? `${speaker}: ${text}` : '';
      })
      .filter(Boolean);
    if (lines.length > 0) {
      sections.push(`CONVERSATION HISTORY:\n${lines.join('\n')}`);
    }
  }
  if (attachments && attachments.length > 0) {
    const attLines = attachments.slice(0, 8).map((a, idx) => {
      const snippet = (a.extractedText || a.summary || '').slice(0, 1200);
      return `[Attachment ${idx + 1}: ${a.name || 'file'} (${a.mimeType || a.type || 'unknown'})]${snippet ? `\n${snippet}` : ''}`;
    });
    sections.push(`CURRENT TURN ATTACHMENTS (also inspectable via analyze_attached_data):\n${attLines.join('\n\n')}`);
  }
  sections.push(`USER REQUEST:\n${prompt}`);
  return sections.join('\n\n');
}

function dedupeSources(sources: readonly GroundingSource[]): GroundingSource[] {
  const seen = new Set<string>();
  const out: GroundingSource[] = [];
  for (const s of sources) {
    if (!s?.uri || seen.has(s.uri)) continue;
    seen.add(s.uri);
    out.push({ title: s.title || s.uri, uri: s.uri });
  }
  return out.slice(0, 12);
}

export async function runAgenticToolLoop(
  options: RunAgenticToolLoopOptions
): Promise<RunAgenticToolLoopResult> {
  const isRequestedDeep =
    Boolean(options.thinkHarder) ||
    (options.activePlugins || []).includes('reasoning_engine') ||
    options.reasoningDepth === 'deep';
  const modelId = options.model || (isRequestedDeep ? DEFAULT_AGENT_MODEL : 'gemini-3.1-flash-lite');
  const callerRole: CallerRole = options.callerRole || 'USER';
  const maxSteps = Math.max(1, Math.min(8, options.maxSteps ?? MAX_AGENT_STEPS));
  const reasoningProfileBase = resolveReasoningEngineProfile({
    thinkHarder: options.thinkHarder,
    reasoningDepth: options.reasoningDepth,
    activePlugins: options.activePlugins,
    modelId,
  });
  const isDeepReasoning = reasoningProfileBase.mode === 'deep_reasoning';
  const stepTimeoutMs = isDeepReasoning ? 14000 : 8000;

  // Constitution input screening
  const constitution = HumanityConstitutionEngine.getInstance();
  const attachmentText = (options.attachments || [])
    .map((a) => a.extractedText || '')
    .join('\n');
  const reqEval = constitution.evaluateRequest(options.prompt, attachmentText);
  if (!reqEval.allowed) {
    const refusal = reqEval.refusalMessage || 'This request conflicts with M2 Humanity Constitution principles.';
    return {
      ok: false,
      text: refusal,
      thinkingContent: '',
      modelId: 'm2-humanity-shield-1.0',
      toolSteps: [],
      sources: [],
      stepsExecuted: 0,
      reasoningProfile: { ...reasoningProfileBase, toolsInvoked: 0 },
      blockedByConstitution: true,
      error: reqEval.refusalMessage || `Blocked (${reqEval.category})`,
    };
  }

  const transport: InteractionTransportFn =
    options.transportOverride ||
    (async (params, abortSignal) => {
      if (!options.ai) {
        throw new Error('Gemini client is not initialized for agentic execution.');
      }
      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          options.ai.interactions.create(
            params as any,
            abortSignal ? { signal: abortSignal } : undefined
          ) as unknown as Promise<InteractionTransportResponse>,
          new Promise<never>((_, reject) => {
            timeoutHandle = setTimeout(
              () => reject(new Error(`Agentic interaction step timed out after ${stepTimeoutMs}ms`)),
              stepTimeoutMs
            );
          }),
        ]);
      } finally {
        if (timeoutHandle) clearTimeout(timeoutHandle);
      }
    });

  // Select registered tools to expose to the model
  const activeToolDefs = options.allowedTools?.length
    ? BUILTIN_TOOLS.filter((t) => options.allowedTools!.includes(t.name))
    : BUILTIN_TOOLS;

  const functionToolDecls: Array<Record<string, unknown>> = activeToolDefs.map((t) => ({
    type: 'function',
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }));

  const plugins = options.activePlugins || [];
  const allowGoogleSearch =
    options.enableWebGrounding !== false &&
    (plugins.length === 0 || plugins.includes('web_search') || plugins.includes('agentic_tools'));
  const allowUrlContext = plugins.length === 0 || plugins.includes('agentic_tools') || plugins.includes('web_search');

  const toolsPayload: Array<Record<string, unknown>> = [
    ...(allowGoogleSearch ? [{ type: 'google_search' }] : []),
    ...(allowUrlContext ? [{ type: 'url_context' }] : []),
    ...functionToolDecls,
  ];

  const systemInstruction = `${options.systemInstruction}${buildReasoningEngineInstruction(isDeepReasoning)}`;
  const toolSteps: AgentToolStepTrace[] = [];
  const collectedSources: GroundingSource[] = [];
  const collectedThoughts: string[] = [];
  const seenCallKeys = new Set<string>();
  let finalText = '';
  let previousInteractionId: string | undefined;
  let stepsExecuted = 0;

  let nextInput: unknown = formatInteractionInputPrompt(
    options.prompt,
    options.history,
    options.attachments
  );

  options.onEvent?.({
    type: 'status',
    status: isDeepReasoning ? 'reasoning_engine_active' : 'agentic_planning',
    modelId,
  });

  for (let step = 0; step < maxSteps; step++) {
    if (options.abortSignal?.aborted) {
      throw new Error('Request aborted by client.');
    }
    stepsExecuted = step + 1;

    const createParams: Record<string, unknown> = {
      model: modelId,
      input: nextInput,
      system_instruction: systemInstruction,
      tools: toolsPayload,
      store: true,
      generation_config: {
        thinking_level: reasoningProfileBase.thinkingLevel,
        thinking_summaries: 'auto',
      },
    };
    if (previousInteractionId) {
      createParams.previous_interaction_id = previousInteractionId;
    }

    const interaction = await transport(createParams, options.abortSignal);
    if (interaction.id) {
      previousInteractionId = interaction.id;
    }

    const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
    const pendingFunctionCalls: Array<{
      id: string;
      name: string;
      arguments: Record<string, unknown>;
    }> = [];

    for (const s of steps) {
      if (!s || typeof s !== 'object') continue;
      if (s.type === 'thought' && Array.isArray(s.summary)) {
        const thoughtText = s.summary
          .map((item) => (typeof item?.text === 'string' ? item.text : ''))
          .filter(Boolean)
          .join('\n');
        if (thoughtText) {
          collectedThoughts.push(thoughtText);
          options.onEvent?.({ type: 'thought', content: thoughtText, modelId });
        }
      } else if (s.type === 'url_context_result' && Array.isArray(s.result)) {
        for (const r of s.result) {
          const url = typeof r?.url === 'string' ? r.url : '';
          if (url && r?.status === 'success') {
            collectedSources.push({ title: url, uri: url });
          }
        }
      } else if (s.type === 'function_call' && s.name) {
        pendingFunctionCalls.push({
          id: s.id || `call_${step}_${pendingFunctionCalls.length + 1}`,
          name: s.name,
          arguments: (s.arguments && typeof s.arguments === 'object' ? s.arguments : {}) as Record<string, unknown>,
        });
      } else if (s.type === 'model_output' && Array.isArray(s.content)) {
        const textBlock = s.content
          .map((c) => (c?.type === 'text' && typeof c.text === 'string' ? c.text : ''))
          .filter(Boolean)
          .join('');
        if (textBlock.trim()) {
          finalText = textBlock;
        }
      }
    }

    if (!finalText && typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
      finalText = interaction.output_text;
    }

    if (pendingFunctionCalls.length === 0) {
      break;
    }

    const functionResultsPayload: Array<Record<string, unknown>> = [];

    for (const call of pendingFunctionCalls) {
      const stepNum = toolSteps.length + 1;
      const callKey = canonicalArgsKey(call.name, call.arguments);

      const callingTrace: AgentToolStepTrace = {
        id: call.id,
        stepIndex: stepNum,
        toolName: call.name,
        status: 'calling',
        riskLevel: TOOL_MAP.get(call.name)?.riskLevel || 'LOW',
        argsSummary: summarizeArgs(call.arguments),
        startedAt: Date.now(),
      };
      options.onEvent?.({ type: 'toolStep', stepTrace: callingTrace });

      if (seenCallKeys.has(callKey)) {
        const dupTrace: AgentToolStepTrace = {
          ...callingTrace,
          status: 'blocked',
          error: 'Duplicate identical tool call blocked by loop guard.',
          durationMs: 1,
          completedAt: Date.now(),
        };
        toolSteps.push(dupTrace);
        options.onEvent?.({ type: 'toolStep', stepTrace: dupTrace });
        functionResultsPayload.push({
          type: 'function_result',
          call_id: call.id,
          name: call.name,
          is_error: true,
          result: JSON.stringify({
            ok: false,
            error: 'Duplicate tool call blocked to prevent an infinite loop. Reuse the previous result or synthesize your answer.',
            retryable: false,
          }),
        });
        continue;
      }

      seenCallKeys.add(callKey);
      options.onEvent?.({ type: 'status', status: `executing_tool:${call.name}`, modelId });

      const execOutcome = await executeRegisteredTool({
        toolName: call.name,
        args: call.arguments,
        callerRole,
        userEmail: options.userEmail,
        attachments: options.attachments,
        stepIndex: stepNum,
        callId: call.id,
        abortSignal: options.abortSignal,
      });

      toolSteps.push(execOutcome.stepTrace);
      options.onEvent?.({ type: 'toolStep', stepTrace: execOutcome.stepTrace });

      if (execOutcome.sources.length > 0) {
        collectedSources.push(...execOutcome.sources);
        options.onEvent?.({
          type: 'sources',
          sources: dedupeSources(collectedSources),
          modelId,
        });
      }

      functionResultsPayload.push({
        type: 'function_result',
        call_id: call.id,
        name: call.name,
        is_error: !execOutcome.ok,
        result: JSON.stringify(execOutcome.result),
      });
    }

    nextInput = functionResultsPayload;
    finalText = '';
  }

  // If maxSteps exhausted without final synthesized text, request final synthesis with tools disabled
  if (!finalText.trim() && previousInteractionId && !options.abortSignal?.aborted) {
    const synthesis = await transport(
      {
        model: modelId,
        previous_interaction_id: previousInteractionId,
        input: 'Now synthesize the verified tool results into a clear, accurate final response for the user without calling additional tools.',
        system_instruction: systemInstruction,
        tools: [],
        store: true,
      },
      options.abortSignal
    );
    const synSteps = Array.isArray(synthesis.steps) ? synthesis.steps : [];
    for (const s of synSteps) {
      if (s.type === 'model_output' && Array.isArray(s.content)) {
        const textBlock = s.content
          .map((c) => (c?.type === 'text' && typeof c.text === 'string' ? c.text : ''))
          .filter(Boolean)
          .join('');
        if (textBlock.trim()) finalText = textBlock;
      }
    }
    if (!finalText && typeof synthesis.output_text === 'string') {
      finalText = synthesis.output_text;
    }
  }

  const dedupedSources = dedupeSources(collectedSources);
  const thinkingContent = collectedThoughts.join('\n\n').trim();
  const outputCheck = finalText.trim() ? constitution.evaluateOutput(finalText) : { allowed: true };
  const safeFinalText = outputCheck.allowed
    ? finalText.trim()
    : 'I cannot present that output because it violates M2 Humanity Constitution safety safeguards.';

  if (safeFinalText) {
    options.onEvent?.({ type: 'chunk', content: safeFinalText, modelId });
  }
  if (dedupedSources.length > 0) {
    options.onEvent?.({ type: 'sources', sources: dedupedSources, modelId });
  }

  return {
    ok: safeFinalText.length > 0,
    text: safeFinalText,
    thinkingContent,
    modelId,
    toolSteps,
    sources: dedupedSources,
    stepsExecuted,
    reasoningProfile: {
      ...reasoningProfileBase,
      toolsInvoked: toolSteps.length,
    },
    blockedByConstitution: !outputCheck.allowed,
    error: safeFinalText.length === 0 ? 'Agentic loop produced no final text output.' : undefined,
  };
}
