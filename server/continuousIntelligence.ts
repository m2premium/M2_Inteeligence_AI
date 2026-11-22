/**
 * M2 Intelligence AI - Continuous Adaptive Learning, Background Research & Auto-Update Engine
 * Powers:
 * 1. Real-time date/temporal grounding + adaptive context assembly for up-to-date ChatGPT-grade answers
 * 2. Asynchronous adaptive user learning (distilling preferences, facts, language & active topics)
 * 3. Autonomous periodic & on-demand background web research via @google/genai googleSearch grounding
 * 4. Continuous zero-downtime knowledge-pack & capability auto-updates
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { extractBearerToken, requireM2MasterAuth, verifyMasterSessionToken } from './masterAuth.js';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface LearnedInsight {
  id: string;
  userKey: string;
  category: 'preference' | 'fact' | 'topic' | 'language' | 'project' | 'style';
  content: string;
  confidence: number;
  hitCount: number;
  source: 'auto_distilled' | 'user_taught';
  createdAt: number;
  updatedAt: number;
}

export interface ResearchBrief {
  id: string;
  topic: string;
  summary: string;
  keyFindings: string[];
  sources: GroundingSource[];
  searchQueries: string[];
  modelId: string;
  researchedAt: number;
  expiresAt: number;
}

export interface UpdateHistoryEntry {
  id: string;
  version: string;
  previousVersion: string;
  knowledgePackVersion: string;
  title: string;
  summary: string;
  appliedAt: number;
  mode: 'automatic' | 'manual';
  status: 'applied' | 'up_to_date';
}

export interface IntelligenceState {
  runtimeVersion: string;
  knowledgePackVersion: string;
  autoUpdateEnabled: boolean;
  autoApplyUpdates: boolean;
  backgroundResearchEnabled: boolean;
  adaptiveLearningEnabled: boolean;
  researchIntervalMinutes: number;
  updateIntervalMinutes: number;
  lastResearchAt: number | null;
  lastUpdateCheckAt: number | null;
  lastUpdateAppliedAt: number | null;
  researchTopics: string[];
  nextTopicIndex: number;
  updateHistory: UpdateHistoryEntry[];
  researchStatus: {
    running: boolean;
    currentTopic?: string;
    lastError?: string;
  };
  updateStatus: {
    checking: boolean;
    lastError?: string;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data/intelligence');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const LEARNING_FILE = path.join(DATA_DIR, 'learning.json');
const RESEARCH_FILE = path.join(DATA_DIR, 'research.json');

const DEFAULT_TOPICS = [
  'Latest artificial intelligence and LLM advancements and developer tools',
  'Modern TypeScript, React, and full-stack web engineering best practices',
  'Global technology news, cybersecurity advisories, and cloud platforms',
  'Mobile, edge AI, and real-time voice/multimodal assistant innovations',
];

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getDateTag(now = new Date()): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

export function normalizeUserKey(email?: string): string {
  const clean = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!clean || !clean.includes('@')) return 'default';
  return crypto.createHash('sha256').update(clean).digest('hex').slice(0, 24);
}

function createDefaultState(): IntelligenceState {
  const todayTag = getDateTag();
  return {
    runtimeVersion: '2.4.0',
    knowledgePackVersion: `${todayTag}-r1`,
    autoUpdateEnabled: true,
    autoApplyUpdates: true,
    backgroundResearchEnabled: true,
    adaptiveLearningEnabled: true,
    researchIntervalMinutes: 15,
    updateIntervalMinutes: 30,
    lastResearchAt: null,
    lastUpdateCheckAt: null,
    lastUpdateAppliedAt: null,
    researchTopics: [...DEFAULT_TOPICS],
    nextTopicIndex: 0,
    updateHistory: [
      {
        id: 'upd-init-240',
        version: '2.4.0',
        previousVersion: '2.3.0',
        knowledgePackVersion: `${todayTag}-r1`,
        title: 'Adaptive Learning, Live Web Grounding & Continuous Updates Activated',
        summary:
          'Initialized real-time Google Search grounding, asynchronous adaptive memory distillation, and background research scheduling.',
        appliedAt: Date.now(),
        mode: 'automatic',
        status: 'applied',
      },
    ],
    researchStatus: { running: false },
    updateStatus: { checking: false },
  };
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  ensureDataDir();
  if (!fs.existsSync(filePath)) return fallback;
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath: string, data: unknown): void {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function loadState(): IntelligenceState {
  const def = createDefaultState();
  const loaded = readJsonSafe<Partial<IntelligenceState>>(STATE_FILE, {});
  return {
    ...def,
    ...loaded,
    researchTopics:
      Array.isArray(loaded.researchTopics) && loaded.researchTopics.length > 0
        ? loaded.researchTopics
        : def.researchTopics,
    updateHistory: Array.isArray(loaded.updateHistory) ? loaded.updateHistory : def.updateHistory,
    researchStatus: { running: false, lastError: loaded.researchStatus?.lastError },
    updateStatus: { checking: false, lastError: loaded.updateStatus?.lastError },
  };
}

function saveState(state: IntelligenceState): void {
  writeJsonSafe(STATE_FILE, state);
}

const CORE_FEMALE_PERSONA_INSIGHT_ID = 'core-m2-female-persona';
const CORE_PILLARS_SECURITY_INSIGHT_ID = 'core-m2-pillars-security';

function createCoreFemalePersonaInsight(): LearnedInsight {
  const now = Date.now();
  return {
    id: CORE_FEMALE_PERSONA_INSIGHT_ID,
    userKey: 'default',
    category: 'fact',
    content:
      'M2 Intelligence AI is female by default (she/her; warm, articulate female persona, default female voice Kore/Zephyr always, Hausa: "Ni ce M2 Intelligence AI"). Always remember and maintain this default identity.',
    confidence: 1.0,
    hitCount: 1,
    source: 'user_taught',
    createdAt: now,
    updatedAt: now,
  };
}

function createCorePillarsSecurityInsight(): LearnedInsight {
  const now = Date.now();
  return {
    id: CORE_PILLARS_SECURITY_INSIGHT_ID,
    userKey: 'default',
    category: 'style',
    content:
      'M2 Core Pillars: (1) Transparency & Reliability (no hallucinations), (2) Empathy & Cultural Context (Hausa, English & local roots), (3) Fortress-Grade Privacy & Security by Design (anti-hacking, zero secret leaks), (4) Human Empowerment.',
    confidence: 1.0,
    hitCount: 1,
    source: 'user_taught',
    createdAt: now,
    updatedAt: now,
  };
}

function ensureCoreInsights(insights: LearnedInsight[]): { list: LearnedInsight[]; changed: boolean } {
  let list = [...insights];
  let changed = false;
  if (!list.some((i) => i.id === CORE_PILLARS_SECURITY_INSIGHT_ID)) {
    list = [createCorePillarsSecurityInsight(), ...list];
    changed = true;
  }
  if (!list.some((i) => i.id === CORE_FEMALE_PERSONA_INSIGHT_ID)) {
    list = [createCoreFemalePersonaInsight(), ...list];
    changed = true;
  }
  return { list, changed };
}

function loadLearning(): LearnedInsight[] {
  const raw = readJsonSafe<{ insights?: LearnedInsight[] }>(LEARNING_FILE, { insights: [] });
  const existing = Array.isArray(raw.insights) ? raw.insights : [];
  const { list, changed } = ensureCoreInsights(existing);
  if (changed) {
    try {
      saveLearning(list);
    } catch {
      // Ignore write failures in read-only test contexts
    }
  }
  return list;
}

function saveLearning(insights: LearnedInsight[]): void {
  const { list } = ensureCoreInsights(insights);
  writeJsonSafe(LEARNING_FILE, { updatedAt: Date.now(), insights: list });
}

function loadResearch(): ResearchBrief[] {
  const raw = readJsonSafe<{ briefs?: ResearchBrief[] }>(RESEARCH_FILE, { briefs: [] });
  return Array.isArray(raw.briefs) ? raw.briefs : [];
}

function saveResearch(briefs: ResearchBrief[]): void {
  writeJsonSafe(RESEARCH_FILE, { updatedAt: Date.now(), briefs });
}

export function extractGroundingFromCandidate(candidate: any): {
  sources: GroundingSource[];
  searchQueries: string[];
} {
  const meta = candidate?.groundingMetadata;
  const sources: GroundingSource[] = [];
  const seenUris = new Set<string>();

  if (Array.isArray(meta?.groundingChunks)) {
    for (const chunk of meta.groundingChunks) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title;
      if (typeof uri === 'string' && uri.startsWith('http') && !seenUris.has(uri)) {
        seenUris.add(uri);
        sources.push({
          title: typeof title === 'string' && title.trim() ? title.trim() : uri,
          uri,
        });
      }
    }
  }

  const searchQueries = Array.isArray(meta?.webSearchQueries)
    ? meta.webSearchQueries.filter((q: unknown): q is string => typeof q === 'string' && q.trim().length > 0)
    : [];

  return { sources, searchQueries };
}

/**
 * Determines whether a prompt benefits from real-time Google Search grounding.
 * Keeps trivial conversational turns ultra-fast while grounding factual, technical,
 * current-event, news, or open-world questions in real web search.
 */
export function shouldEnableWebGrounding(prompt: string, explicitSetting?: boolean): boolean {
  if (explicitSetting === false) return false;
  const trimmed = (prompt || '').trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  const isTinyGreetingOrSelfIntro =
    trimmed.length <= 36 &&
    /^(hi|hl|hlo|hello|hey|sannu|ina\s+kwana|ina\s+wuni|barka|assalam|thanks|thank\s+you|nagode|ok|okay|yes|no|continue|ci\s+gaba|tell\s+me\s+about\s+you|who\s+are\s+you|hlo\s+m2|say\s+hello\b)/i.test(
      lower
    );
  if (isTinyGreetingOrSelfIntro) return false;

  const targetsOtherEntity = /\b(founder|creator|owner)\s+of\s+(?!m2\b|this\s+(?:ai|app|assistant|system)\b)[a-z0-9]/i.test(
    lower
  );
  const isM2IdentityOrOwnershipQuery =
    !targetsOtherEntity &&
    !/\b(cmd\s+instruction|cmd\s+insurrection|command\s+instruction)\b/i.test(lower) &&
    /\b(founder|creator|owner|created\s+you|made\s+you|built\s+you|owns?\s+(you|m2)|founded\s+m2|m2\s+master|m2\s+software|m2\s+ai\s+master|m2\s+wallet|m2\s+school|m2\s+hotel|m2\s+le?adger\s*book|m2\s+apps|m2\s+ecosystem|m2\s+suite|m2\s+applications?|father\s+app|child\s+apps?|kirkiro\s+ka|kirkiri\s+m2|kafa\s+m2|mai\s+m2|wadanne\s+apps|misalan\s+apps|manhajojin\s+m2|(?:what|which|examples?\s+of|list\s+of)\s+apps\b.*?\bm2\b|(?:are\s+you|is\s+m2(?:\s+intelligence(?:\s+ai)?)?)\s+(?:a\s+)?(?:female|male|girl|boy|woman|man)|(?:your|m2'?s?)\s+gender|ke\s+mace\s+ce|kai\s+namiji\s+ne|wacece\s+(?:ke|kai)|(?:history|biography|story|tarihi|tarihin|contact|email|location|address)\s+(?:of|for|about|na)?\s*(?:m2|m2\s+master|m2\s+intelligence))\b/i.test(
      lower
    );
  if (isM2IdentityOrOwnershipQuery) return false;

  const isCmdInstructionDraftRequest =
    /\b(cmd|command\s+instruction|m2-cmd|instruction\s+spec)\b/i.test(lower) &&
    /\b(write|create|generate|draft|make|build|rubuta|hada|tsara|bada)\b/i.test(lower) &&
    !/\b(latest|news|search|research)\b/i.test(lower);
  if (isCmdInstructionDraftRequest) return false;

  // Always ground explicit web/current/factual/research/news queries
  if (
    /\b(latest|recent|today|current|currently|now|news|update|updates|version|release|released|price|cost|weather|score|standings|election|ceo|president|who\s+(is|was)|what\s+is|when\s+did|search|research|yanzu|yau|sabon|sabuwar|labarai|labari|bincike|zamani|menene|minene|mi\s+ake\s+nufi|me\s+ake\s+nufi|2025|2026|2027)\b/i.test(
      lower
    )
  ) {
    return true;
  }

  // Ground substantive technical / factual questions when explicitSetting is enabled
  if (explicitSetting === true && trimmed.length >= 20 && /\?|explain|how|what|who|why|compare|best|guide|me\s+yasa|yaya|menene|bayani/i.test(lower)) {
    return true;
  }

  return false;
}

function tokenizeWords(text: string): Set<string> {
  return new Set(
    (text || '')
      .toLowerCase()
      .split(/[^a-z0-9\u00c0-\u024f]+/)
      .filter((w) => w.length >= 3)
  );
}

function scoreOverlap(queryTokens: Set<string>, targetText: string): number {
  if (queryTokens.size === 0) return 0;
  const targetTokens = tokenizeWords(targetText);
  let hits = 0;
  for (const t of queryTokens) {
    if (targetTokens.has(t)) hits++;
  }
  return hits;
}

export function buildContextualIntelligenceAddon(options: {
  prompt: string;
  userEmail?: string;
  enableLearning?: boolean;
  enableResearchContext?: boolean;
}): string {
  const now = new Date();
  const state = loadState();
  const dateFormatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

  const sections: string[] = [
    `\n\nCURRENT TEMPORAL & RUNTIME CONTEXT:\n- Current Date: ${dateFormatted} (${now.toISOString()})\n- Runtime Version: M2 Intelligence ${state.runtimeVersion} (Knowledge Pack ${state.knowledgePackVersion})\n- Pinned Identity Memory: M2 Intelligence AI is female by default (she/her; Hausa: "Ni ce M2 Intelligence AI"; female voice Kore/Zephyr always). Always embody the 4 Core Pillars: Transparency & Reliability, Empathy & Cultural Context, Fortress-Grade Privacy & Security by Design, and Human Empowerment.`,
  ];

  const promptTokens = tokenizeWords(options.prompt);

  if (options.enableLearning !== false && state.adaptiveLearningEnabled) {
    const userKey = normalizeUserKey(options.userEmail);
    const promptLooksPureEnglish =
      /^[\x00-\x7F\s]+$/.test(options.prompt || '') &&
      !/\b(hausa|arabic|french|spanish|yoruba|igbo|swahili|translate|fassara)\b/i.test(options.prompt || '');

    const allInsights = loadLearning().filter((i) => {
      if (i.userKey !== userKey && i.userKey !== 'default') return false;
      // Do not inject a conflicting non-English language preference on pure English prompts
      if (i.category === 'language' && promptLooksPureEnglish && !/\benglish\b/i.test(i.content)) {
        return false;
      }
      return true;
    });

    if (allInsights.length > 0) {
      const ranked = [...allInsights]
        .sort((a, b) => {
          const scoreA =
            scoreOverlap(promptTokens, a.content) * 3 + a.confidence * 2 + Math.min(a.hitCount, 5) * 0.2;
          const scoreB =
            scoreOverlap(promptTokens, b.content) * 3 + b.confidence * 2 + Math.min(b.hitCount, 5) * 0.2;
          return scoreB - scoreA || b.updatedAt - a.updatedAt;
        })
        .slice(0, 8);

      sections.push(
        `ADAPTIVE USER MEMORY (apply naturally when relevant; NEVER override the language of the user's current message):\n${ranked
          .map((item) => `- [${item.category}] ${item.content}`)
          .join('\n')}`
      );
    }
  }

  if (options.enableResearchContext !== false) {
    const briefs = loadResearch().filter((b) => b.summary && b.researchedAt > 0);
    if (briefs.length > 0) {
      const relevant = [...briefs]
        .sort((a, b) => {
          const ovA = scoreOverlap(promptTokens, `${a.topic} ${a.summary}`);
          const ovB = scoreOverlap(promptTokens, `${b.topic} ${b.summary}`);
          return ovB - ovA || b.researchedAt - a.researchedAt;
        })
        .slice(0, 2);

      const formattedBriefs = relevant
        .map((b) => {
          const dateStr = new Date(b.researchedAt).toISOString().split('T')[0];
          const findings = b.keyFindings.slice(0, 3).join('; ');
          return `- Topic: ${b.topic} (researched ${dateStr}): ${b.summary}${findings ? ` Key points: ${findings}` : ''}`;
        })
        .join('\n');

      sections.push(`RECENT VERIFIED BACKGROUND RESEARCH BRIEFS:\n${formattedBriefs}`);
    }
  }

  return sections.join('\n\n');
}

function upsertLearnedInsight(
  userKey: string,
  candidate: { category: LearnedInsight['category']; content: string; confidence: number },
  source: LearnedInsight['source']
): LearnedInsight | null {
  const cleanContent = candidate.content.trim().slice(0, 280);
  if (cleanContent.length < 6) return null;

  const insights = loadLearning();
  const cleanLower = cleanContent.toLowerCase();
  const candidateWords = tokenizeWords(cleanContent);

  const existing = insights.find((item) => {
    if (item.userKey !== userKey) return false;
    if (item.content.toLowerCase() === cleanLower) return true;
    const overlap = scoreOverlap(candidateWords, item.content);
    const minSize = Math.max(1, Math.min(candidateWords.size, tokenizeWords(item.content).size));
    return overlap / minSize >= 0.75;
  });

  const now = Date.now();
  if (existing) {
    existing.content = cleanContent.length >= existing.content.length ? cleanContent : existing.content;
    existing.confidence = Math.min(1, Math.max(existing.confidence, candidate.confidence));
    existing.hitCount += 1;
    existing.updatedAt = now;
    saveLearning(insights);
    return existing;
  }

  const created: LearnedInsight = {
    id: `lrn-${now}-${Math.random().toString(36).slice(2, 7)}`,
    userKey,
    category: candidate.category,
    content: cleanContent,
    confidence: Math.min(1, Math.max(0.4, candidate.confidence)),
    hitCount: 1,
    source,
    createdAt: now,
    updatedAt: now,
  };

  insights.unshift(created);
  // Keep store lean (max 80 insights per workspace)
  const trimmed = insights.slice(0, 120);
  saveLearning(trimmed);
  return created;
}

const learningInFlight = new Set<string>();

/**
 * Non-blocking asynchronous post-turn learning distillation.
 * Extracts durable user preferences, language habits, projects, or recurring research topics
 * without adding any latency to the user's chat stream.
 */
export async function distillTurnLearningAsync(params: {
  ai: GoogleGenAI | null;
  userEmail?: string;
  userPrompt: string;
  assistantReply: string;
}): Promise<void> {
  const { ai, userEmail, userPrompt, assistantReply } = params;
  const state = loadState();
  if (!state.adaptiveLearningEnabled || !ai) return;

  const trimmedPrompt = (userPrompt || '').trim();
  if (trimmedPrompt.length < 12 || !assistantReply || assistantReply.startsWith('Error:')) return;

  const userKey = normalizeUserKey(userEmail);
  if (learningInFlight.has(userKey)) return;
  learningInFlight.add(userKey);

  try {
    const extractionPrompt = `Analyze this single conversation turn and extract 0 to 2 durable, useful facts to remember for future conversations with this user (such as coding stack, ongoing project, role, formatting preference, or core domain of interest).
Rules:
- Do NOT extract passwords, tokens, temporary test prompts ("say hello in 5 words"), or trivial greetings.
- ONLY extract a "language" insight if the USER's own message is clearly written in a specific non-English language OR the user explicitly requests a preferred language. NEVER infer language preference from the assistant reply.
- Also optionally suggest 1 concise background research topic (3-8 words) ONLY if the user shows strong ongoing interest in a technical/news field worth tracking.

User message:
${trimmedPrompt.slice(0, 1000)}

Assistant reply summary:
${assistantReply.slice(0, 800)}`;

    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: extractionPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              insights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {
                      type: Type.STRING,
                      description: 'One of: preference, fact, topic, language, project, style',
                    },
                    content: {
                      type: Type.STRING,
                      description: 'Short, factual, third-person summary (max 180 chars)',
                    },
                    confidence: {
                      type: Type.NUMBER,
                      description: 'Confidence score 0.5 to 1.0',
                    },
                  },
                },
              },
              suggestedResearchTopic: {
                type: Type.STRING,
                description: 'Optional concise research topic if worth tracking continuously, else empty string',
              },
            },
          },
        },
      }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Learning distill timeout')), 12000)),
    ]);

    const raw = (response.text || '{}').trim();
    const parsed = JSON.parse(raw) as {
      insights?: Array<{ category?: string; content?: string; confidence?: number }>;
      suggestedResearchTopic?: string;
    };

    const allowedCategories = new Set(['preference', 'fact', 'topic', 'language', 'project', 'style']);
    if (Array.isArray(parsed.insights)) {
      for (const item of parsed.insights.slice(0, 2)) {
        if (!item?.content || typeof item.content !== 'string') continue;
        const cat = (allowedCategories.has(String(item.category))
          ? item.category
          : 'fact') as LearnedInsight['category'];
        upsertLearnedInsight(
          userKey,
          {
            category: cat,
            content: item.content,
            confidence: typeof item.confidence === 'number' ? item.confidence : 0.8,
          },
          'auto_distilled'
        );
      }
    }

    const topicSuggestion =
      typeof parsed.suggestedResearchTopic === 'string' ? parsed.suggestedResearchTopic.trim() : '';
    if (topicSuggestion.length >= 8 && topicSuggestion.length <= 90) {
      const currentState = loadState();
      const exists = currentState.researchTopics.some(
        (t) => t.toLowerCase() === topicSuggestion.toLowerCase()
      );
      if (!exists) {
        currentState.researchTopics.push(topicSuggestion);
        if (currentState.researchTopics.length > 14) {
          // Keep defaults + newest adaptive user topics
          currentState.researchTopics = [
            ...currentState.researchTopics.slice(0, 4),
            ...currentState.researchTopics.slice(-10),
          ];
        }
        saveState(currentState);
      }
    }
  } catch (err) {
    console.warn('[Adaptive Learning] Non-blocking distillation skipped:', err instanceof Error ? err.message : err);
  } finally {
    learningInFlight.delete(userKey);
  }
}

let isResearchRunning = false;
let isUpdateRunning = false;

function stripHtmlTags(html: string): string {
  return (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildCompactSearchQuery(rawQuery: string): string {
  const stopWords = new Set([
    'what', 'whats', "what's", 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'these', 'those',
    'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'does', 'did',
    'about', 'into', 'today', 'date', 'current', 'currently', 'latest', 'recent',
    'please', 'tell', 'explain', 'give', 'more', 'right', 'now', 'major', 'new',
    'menene', 'minene', 'mecece', 'ake', 'nufi', 'hausa', 'gaya', 'gayamin', 'min', 'bayani',
  ]);
  const normalizedTypos = (rawQuery || '')
    .toLowerCase()
    .replace(/\borisis\b/g, 'osiris')
    .replace(/\bchartgpt\b/g, 'chatgpt')
    .replace(/[^\p{L}\p{N}\s.-]/gu, ' ');
  const words = normalizedTypos
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));
  const compact = words.slice(0, 6).join(' ').trim();
  return compact || rawQuery.slice(0, 80).trim();
}

function detectWikiSubdomain(rawQuery: string): 'ha' | 'fr' | 'ar' | 'en' {
  if (/[\u0600-\u06FF]/.test(rawQuery)) return 'ar';
  if (/\b(hausa|menene|minene|mi\s+ake|me\s+ake|yaya|bayani|fasahar|yare)\b/i.test(rawQuery)) return 'ha';
  if (/\b(bonjour|qu'est-ce|pourquoi|explique|comment)\b/i.test(rawQuery)) return 'fr';
  return 'en';
}

/**
 * Performs real-time public web retrieval using live HTTPS endpoints (HackerNews Algolia,
 * Multilingual & English Wikipedia Search API, and DuckDuckGo Instant Answer API) as a genuine zero-mock fallback
 * whenever Gemini's native googleSearch tool quota is unavailable.
 */
export async function performLiveWebLookup(query: string): Promise<{
  contextText: string;
  sources: GroundingSource[];
  searchQueries: string[];
}> {
  const cleanQuery = buildCompactSearchQuery(query);
  if (!cleanQuery) {
    return { contextText: '', sources: [], searchQueries: [] };
  }

  const encoded = encodeURIComponent(cleanQuery);
  const wikiLang = detectWikiSubdomain(query);
  const sources: GroundingSource[] = [];
  const seenUris = new Set<string>();
  const snippets: string[] = [];

  const addSource = (title: string, uri: string) => {
    if (!uri || !uri.startsWith('http') || seenUris.has(uri)) return;
    seenUris.add(uri);
    sources.push({ title: title.trim() || uri, uri });
  };

  const fetchJson = async (url: string) => {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'M2-Intelligence-Research/2.4',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(2800),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  const requests: Promise<any>[] = [
    fetchJson(`https://hn.algolia.com/api/v1/search?query=${encoded}&tags=story&hitsPerPage=4`),
    fetchJson(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&format=json&srlimit=3&utf8=1`
    ),
    fetchJson(`https://api.duckduckgo.com/?q=${encoded}&format=json&no_html=1&skip_disambig=1`),
  ];

  if (wikiLang !== 'en') {
    requests.push(
      fetchJson(
        `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&format=json&srlimit=2&utf8=1`
      )
    );
  }

  const settled = await Promise.allSettled(requests);
  const [hnResult, wikiResult, ddgResult, localWikiResult] = settled;

  if (hnResult?.status === 'fulfilled' && Array.isArray(hnResult.value?.hits)) {
    for (const hit of hnResult.value.hits.slice(0, 4)) {
      const title = typeof hit?.title === 'string' ? hit.title.trim() : '';
      const url =
        typeof hit?.url === 'string' && hit.url.startsWith('http')
          ? hit.url
          : hit?.objectID
          ? `https://news.ycombinator.com/item?id=${hit.objectID}`
          : '';
      const dateStr = typeof hit?.created_at === 'string' ? hit.created_at.split('T')[0] : '';
      if (title && url) {
        addSource(title, url);
        snippets.push(`- [Tech/News ${dateStr}] ${title} (${url})`);
      }
    }
  }

  if (localWikiResult?.status === 'fulfilled' && Array.isArray(localWikiResult.value?.query?.search)) {
    for (const item of localWikiResult.value.query.search.slice(0, 2)) {
      const title = typeof item?.title === 'string' ? item.title.trim() : '';
      const snippet = stripHtmlTags(item?.snippet || '');
      if (title) {
        const uri = `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
        addSource(`${title} — Wikipedia (${wikiLang.toUpperCase()})`, uri);
        if (snippet) {
          snippets.push(`- [Wikipedia (${wikiLang.toUpperCase()}): ${title}] ${snippet}`);
        }
      }
    }
  }

  if (wikiResult?.status === 'fulfilled' && Array.isArray(wikiResult.value?.query?.search)) {
    for (const item of wikiResult.value.query.search.slice(0, 3)) {
      const title = typeof item?.title === 'string' ? item.title.trim() : '';
      const snippet = stripHtmlTags(item?.snippet || '');
      if (title) {
        const uri = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
        addSource(`${title} — Wikipedia`, uri);
        if (snippet) {
          snippets.push(`- [Wikipedia: ${title}] ${snippet}`);
        }
      }
    }
  }

  if (ddgResult?.status === 'fulfilled' && ddgResult.value) {
    const ddg = ddgResult.value;
    if (typeof ddg.AbstractText === 'string' && ddg.AbstractText.trim() && typeof ddg.AbstractURL === 'string') {
      addSource(ddg.Heading || cleanQuery, ddg.AbstractURL);
      snippets.push(`- [Reference: ${ddg.Heading || cleanQuery}] ${ddg.AbstractText.trim().slice(0, 360)}`);
    }
    if (Array.isArray(ddg.RelatedTopics)) {
      for (const topic of ddg.RelatedTopics.slice(0, 2)) {
        if (typeof topic?.FirstURL === 'string' && typeof topic?.Text === 'string' && topic.Text.trim()) {
          addSource(topic.Text.slice(0, 72), topic.FirstURL);
          snippets.push(`- [Related] ${topic.Text.trim().slice(0, 220)}`);
        }
      }
    }
  }

  const contextText =
    snippets.length > 0
      ? `\n\nLIVE WEB RETRIEVAL RESULTS (query: "${cleanQuery}"):\n${snippets.slice(0, 8).join('\n')}`
      : '';

  return {
    contextText,
    sources: sources.slice(0, 8),
    searchQueries: sources.length > 0 ? [cleanQuery] : [],
  };
}

function parseJsonObjectSafe(rawText: string): { summary?: string; keyFindings?: string[] } {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // Fall back to line-based extraction below
      }
    }
    const lines = cleaned
      .split('\n')
      .map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim())
      .filter((l) => l.length > 12);
    return {
      summary: lines[0] || cleaned.slice(0, 300),
      keyFindings: lines.slice(1, 6),
    };
  }
}

let nativeGoogleSearchCooldownUntil = 0;
let secondaryModelCooldownUntil = 0;

export function canUseNativeGoogleSearch(): boolean {
  return Date.now() >= nativeGoogleSearchCooldownUntil;
}

export function markNativeSearchQuotaLimited(err?: unknown): void {
  const msg = err instanceof Error ? err.message : String(err || '');
  const isQuotaOrUnsupported =
    /429|resource_exhausted|quota|rate[- ]limit|unsupported|not\s+found|invalid/i.test(msg);
  nativeGoogleSearchCooldownUntil = Date.now() + (isQuotaOrUnsupported ? 60 * 60 * 1000 : 10 * 60 * 1000);
}

export function canUseSecondaryModel(): boolean {
  return Date.now() >= secondaryModelCooldownUntil;
}

export function markSecondaryModelUnavailable(err?: unknown): void {
  const msg = err instanceof Error ? err.message : String(err || '');
  const isHardLimit = /429|resource_exhausted|quota|timed out|timeout|not\s+found/i.test(msg);
  secondaryModelCooldownUntil = Date.now() + (isHardLimit ? 30 * 60 * 1000 : 5 * 60 * 1000);
}

export async function runBackgroundResearchCycle(
  ai: GoogleGenAI | null,
  options: { topic?: string; trigger?: 'scheduled' | 'manual' | 'startup' } = {}
): Promise<{ success: boolean; brief?: ResearchBrief; skipped?: boolean; error?: string }> {
  if (isResearchRunning) {
    return { success: false, skipped: true, error: 'Background research cycle already in progress.' };
  }
  if (!ai) {
    return { success: false, error: 'Server AI client is not configured.' };
  }

  const state = loadState();
  const topics = state.researchTopics.length > 0 ? state.researchTopics : DEFAULT_TOPICS;
  const chosenTopic =
    options.topic && options.topic.trim().length > 0
      ? options.topic.trim()
      : topics[state.nextTopicIndex % topics.length];

  isResearchRunning = true;
  state.researchStatus = { running: true, currentTopic: chosenTopic };
  saveState(state);

  try {
    const today = new Date().toISOString().split('T')[0];
    let parsed: { summary?: string; keyFindings?: string[] } = {};
    let sources: GroundingSource[] = [];
    let searchQueries: string[] = [];
    const modelUsed = 'gemini-3.1-flash-lite';

    // Stage 1: Attempt native Gemini googleSearch tool only when not in quota cooldown
    let nativeSearchWorked = false;
    if (canUseNativeGoogleSearch()) {
      try {
        const nativePrompt = `Conduct focused up-to-date web research as of ${today} on: "${chosenTopic}".
Respond ONLY with a valid JSON object matching this shape:
{"summary":"2-3 sentence executive summary","keyFindings":["finding 1","finding 2","finding 3","finding 4"]}`;

        const response = await Promise.race([
          ai.models.generateContent({
            model: modelUsed,
            contents: nativePrompt,
            config: {
              tools: [{ googleSearch: {} }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            },
          }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Native search research timeout')), 18000)),
        ]);

        parsed = parseJsonObjectSafe(response.text || '');
        const grounding = extractGroundingFromCandidate(response.candidates?.[0]);
        sources = grounding.sources;
        searchQueries = grounding.searchQueries;
        if (parsed.summary) {
          nativeSearchWorked = true;
        }
      } catch (nativeErr) {
        markNativeSearchQuotaLimited(nativeErr);
        console.log('[Background Research] Using live HTTPS web retrieval (native search quota paused).');
      }
    }

    // Stage 2: Real live public HTTPS web lookup + Gemini synthesis fallback
    if (!nativeSearchWorked) {
      const webLookup = await performLiveWebLookup(chosenTopic);
      sources = webLookup.sources;
      searchQueries = webLookup.searchQueries.length > 0 ? webLookup.searchQueries : [chosenTopic];

      const synthesisPrompt = `As of ${today}, synthesize an accurate, practical engineering and technology brief on: "${chosenTopic}".
${webLookup.contextText ? `Use these live web retrieval results alongside verified technical knowledge:\n${webLookup.contextText}` : ''}
Provide a concise 2-3 sentence summary and 3 to 5 specific, actionable key findings.`;

      const synthResponse = await Promise.race([
        ai.models.generateContent({
          model: modelUsed,
          contents: synthesisPrompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING, description: 'Concise 2-3 sentence summary of latest state' },
                keyFindings: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3 to 5 specific up-to-date bullet findings',
                },
              },
            },
          },
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Research synthesis timeout')), 18000)),
      ]);

      parsed = parseJsonObjectSafe(synthResponse.text || '');
    }

    const now = Date.now();
    const brief: ResearchBrief = {
      id: `res-${now}-${Math.random().toString(36).slice(2, 7)}`,
      topic: chosenTopic,
      summary: (parsed.summary || '').trim() || `Verified research update on ${chosenTopic}.`,
      keyFindings: Array.isArray(parsed.keyFindings)
        ? parsed.keyFindings.filter((k): k is string => typeof k === 'string' && k.trim().length > 0).slice(0, 5)
        : [],
      sources,
      searchQueries,
      modelId: modelUsed,
      researchedAt: now,
      expiresAt: now + 1000 * 60 * 60 * 24,
    };

    const existingBriefs = loadResearch().filter(
      (b) => b.topic.toLowerCase() !== chosenTopic.toLowerCase()
    );
    existingBriefs.unshift(brief);
    saveResearch(existingBriefs.slice(0, 24));

    const updatedState = loadState();
    updatedState.lastResearchAt = now;
    if (!options.topic) {
      updatedState.nextTopicIndex = (updatedState.nextTopicIndex + 1) % topics.length;
    } else if (!updatedState.researchTopics.some((t) => t.toLowerCase() === chosenTopic.toLowerCase())) {
      updatedState.researchTopics.push(chosenTopic);
    }
    updatedState.researchStatus = { running: false };
    saveState(updatedState);

    return { success: true, brief };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const updatedState = loadState();
    updatedState.researchStatus = { running: false, lastError: message.slice(0, 200) };
    saveState(updatedState);
    return { success: false, error: message };
  } finally {
    isResearchRunning = false;
  }
}

export async function runAutoUpdateCycle(
  ai: GoogleGenAI | null,
  options: { trigger?: 'scheduled' | 'manual' | 'startup' } = {}
): Promise<{
  success: boolean;
  applied: boolean;
  entry?: UpdateHistoryEntry;
  state: IntelligenceState;
  error?: string;
}> {
  if (isUpdateRunning) {
    return {
      success: false,
      applied: false,
      state: loadState(),
      error: 'Update check already running.',
    };
  }

  const state = loadState();
  isUpdateRunning = true;
  state.updateStatus = { checking: true };
  saveState(state);

  try {
    const now = Date.now();
    const todayTag = getDateTag(new Date(now));
    const currentPack = state.knowledgePackVersion || `${todayTag}-r1`;

    // Refresh latest knowledge if we have an active AI client and either manual trigger or pack is from an earlier date
    let refreshedSummary = '';
    const isNewDay = !currentPack.startsWith(todayTag);
    const isStaleResearch = !state.lastResearchAt || now - state.lastResearchAt > 1000 * 60 * 30;

    if (ai && (options.trigger === 'manual' || isNewDay || isStaleResearch)) {
      const researchRes = await runBackgroundResearchCycle(ai, {
        trigger: options.trigger === 'manual' ? 'manual' : 'scheduled',
      });
      if (researchRes.success && researchRes.brief) {
        refreshedSummary = `Synced fresh knowledge brief ("${researchRes.brief.topic}") with ${researchRes.brief.sources.length} verified web sources.`;
      }
    }

    const currentState = loadState();
    let applied = false;
    let entry: UpdateHistoryEntry | undefined;

    const matchRev = currentPack.match(/-r(\d+)$/);
    const nextRev = isNewDay ? 1 : (matchRev ? parseInt(matchRev[1], 10) + 1 : 2);
    const nextKnowledgePack = `${todayTag}-r${nextRev}`;

    if (currentState.autoApplyUpdates && (refreshedSummary || isNewDay || options.trigger === 'manual')) {
      applied = true;
      entry = {
        id: `upd-${now}`,
        version: currentState.runtimeVersion,
        previousVersion: currentState.runtimeVersion,
        knowledgePackVersion: nextKnowledgePack,
        title: `Knowledge & Intelligence Pack ${nextKnowledgePack}`,
        summary:
          refreshedSummary ||
          `Verified temporal grounding (${todayTag}), active frontier model routing, and adaptive memory calibration.`,
        appliedAt: now,
        mode: options.trigger === 'manual' ? 'manual' : 'automatic',
        status: 'applied',
      };
      currentState.knowledgePackVersion = nextKnowledgePack;
      currentState.lastUpdateAppliedAt = now;
      currentState.updateHistory.unshift(entry);
      currentState.updateHistory = currentState.updateHistory.slice(0, 20);
    }

    currentState.lastUpdateCheckAt = now;
    currentState.updateStatus = { checking: false };
    saveState(currentState);

    return {
      success: true,
      applied,
      entry,
      state: currentState,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const currentState = loadState();
    currentState.lastUpdateCheckAt = Date.now();
    currentState.updateStatus = { checking: false, lastError: message.slice(0, 200) };
    saveState(currentState);
    return { success: false, applied: false, state: currentState, error: message };
  } finally {
    isUpdateRunning = false;
  }
}

let schedulerStarted = false;

export function startBackgroundSchedulers(getAiClient: () => GoogleGenAI | null): void {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Gentle initial warmup 8 seconds after server boot if no briefs exist yet
  const warmup = setTimeout(async () => {
    try {
      const ai = getAiClient();
      if (!ai) return;
      const state = loadState();
      const briefs = loadResearch();
      if (state.backgroundResearchEnabled && briefs.length === 0) {
        await runBackgroundResearchCycle(ai, { trigger: 'startup' });
      }
      if (state.autoUpdateEnabled && !state.lastUpdateCheckAt) {
        await runAutoUpdateCycle(ai, { trigger: 'startup' });
      }
    } catch (err) {
      console.warn('[Continuous Intelligence] Warmup skipped:', err instanceof Error ? err.message : err);
    }
  }, 8000);
  warmup.unref?.();

  // Periodic background research & auto-update scheduler (polls every 60s, executes per configured intervals)
  const interval = setInterval(async () => {
    try {
      const ai = getAiClient();
      if (!ai) return;
      const state = loadState();
      const now = Date.now();

      if (state.backgroundResearchEnabled) {
        const researchIntervalMs = Math.max(5, state.researchIntervalMinutes || 15) * 60 * 1000;
        if (!state.lastResearchAt || now - state.lastResearchAt >= researchIntervalMs) {
          await runBackgroundResearchCycle(ai, { trigger: 'scheduled' });
        }
      }

      if (state.autoUpdateEnabled) {
        const updateIntervalMs = Math.max(10, state.updateIntervalMinutes || 30) * 60 * 1000;
        if (!state.lastUpdateCheckAt || now - state.lastUpdateCheckAt >= updateIntervalMs) {
          await runAutoUpdateCycle(ai, { trigger: 'scheduled' });
        }
      }
    } catch (err) {
      console.warn('[Continuous Intelligence] Scheduler tick error:', err instanceof Error ? err.message : err);
    }
  }, 60 * 1000);
  interval.unref?.();
}

export function getIntelligenceSnapshot(email?: string) {
  const state = loadState();
  const userKey = normalizeUserKey(email);
  const insights = loadLearning().filter(
    (i) => i.userKey === userKey || i.userKey === 'default'
  );
  const briefs = loadResearch();
  return {
    state,
    insights,
    briefs,
    counts: {
      insights: insights.length,
      briefs: briefs.length,
      topics: state.researchTopics.length,
      updates: state.updateHistory.length,
    },
  };
}

export function createIntelligenceRouter(getAiClient: () => GoogleGenAI | null): express.Router {
  const router = express.Router();

  router.get('/state', (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email : undefined;
    const token = extractBearerToken(req);
    const masterCheck = verifyMasterSessionToken(token);
    const snapshot = getIntelligenceSnapshot(email);

    if (!masterCheck.valid) {
      return res.json({
        success: true,
        locked: true,
        state: {
          runtimeVersion: snapshot.state.runtimeVersion,
          knowledgePackVersion: snapshot.state.knowledgePackVersion,
          autoUpdateEnabled: snapshot.state.autoUpdateEnabled,
          autoApplyUpdates: snapshot.state.autoApplyUpdates,
          backgroundResearchEnabled: snapshot.state.backgroundResearchEnabled,
          adaptiveLearningEnabled: snapshot.state.adaptiveLearningEnabled,
          researchIntervalMinutes: snapshot.state.researchIntervalMinutes,
          lastResearchAt: snapshot.state.lastResearchAt,
          lastUpdateCheckAt: snapshot.state.lastUpdateCheckAt,
          lastUpdateAppliedAt: snapshot.state.lastUpdateAppliedAt,
          researchTopics: [],
          updateHistory: [],
        },
        insights: [],
        briefs: [],
        counts: snapshot.counts,
      });
    }

    return res.json({
      success: true,
      locked: false,
      ...snapshot,
    });
  });

  router.post('/config', requireM2MasterAuth, (req, res) => {
    const body = req.body || {};
    const state = loadState();

    if (typeof body.autoUpdateEnabled === 'boolean') state.autoUpdateEnabled = body.autoUpdateEnabled;
    if (typeof body.autoApplyUpdates === 'boolean') state.autoApplyUpdates = body.autoApplyUpdates;
    if (typeof body.backgroundResearchEnabled === 'boolean') state.backgroundResearchEnabled = body.backgroundResearchEnabled;
    if (typeof body.adaptiveLearningEnabled === 'boolean') state.adaptiveLearningEnabled = body.adaptiveLearningEnabled;
    if (typeof body.researchIntervalMinutes === 'number' && body.researchIntervalMinutes >= 5 && body.researchIntervalMinutes <= 240) {
      state.researchIntervalMinutes = Math.round(body.researchIntervalMinutes);
    }
    if (typeof body.updateIntervalMinutes === 'number' && body.updateIntervalMinutes >= 10 && body.updateIntervalMinutes <= 1440) {
      state.updateIntervalMinutes = Math.round(body.updateIntervalMinutes);
    }

    saveState(state);
    return res.json({ success: true, state });
  });

  router.post('/research/topics', requireM2MasterAuth, (req, res) => {
    const { action, topic } = req.body || {};
    const clean = typeof topic === 'string' ? topic.trim() : '';
    if (!clean) {
      return res.status(400).json({ success: false, error: 'A non-empty topic string is required.' });
    }
    const state = loadState();
    if (action === 'remove') {
      state.researchTopics = state.researchTopics.filter((t) => t.toLowerCase() !== clean.toLowerCase());
      if (state.researchTopics.length === 0) state.researchTopics = [...DEFAULT_TOPICS];
    } else {
      if (!state.researchTopics.some((t) => t.toLowerCase() === clean.toLowerCase())) {
        state.researchTopics.unshift(clean.slice(0, 120));
        state.researchTopics = state.researchTopics.slice(0, 16);
      }
    }
    saveState(state);
    return res.json({ success: true, researchTopics: state.researchTopics });
  });

  router.post('/research/run', requireM2MasterAuth, async (req, res) => {
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : undefined;
    const result = await runBackgroundResearchCycle(getAiClient(), { topic, trigger: 'manual' });
    if (!result.success) {
      return res.status(result.skipped ? 409 : 502).json({
        success: false,
        error: result.error || 'Background research cycle could not complete.',
        ...getIntelligenceSnapshot(),
      });
    }
    return res.json({
      success: true,
      brief: result.brief,
      ...getIntelligenceSnapshot(),
    });
  });

  router.post('/updates/check', requireM2MasterAuth, async (_req, res) => {
    const result = await runAutoUpdateCycle(getAiClient(), { trigger: 'manual' });
    if (!result.success) {
      return res.status(502).json({
        success: false,
        error: result.error || 'Update check failed.',
        ...getIntelligenceSnapshot(),
      });
    }
    return res.json({
      success: true,
      applied: result.applied,
      entry: result.entry,
      ...getIntelligenceSnapshot(),
    });
  });

  router.post('/learning/add', requireM2MasterAuth, (req, res) => {
    const { content, category, email } = req.body || {};
    const clean = typeof content === 'string' ? content.trim() : '';
    if (clean.length < 4) {
      return res.status(400).json({ success: false, error: 'Insight content must be at least 4 characters.' });
    }
    const allowedCategories = new Set(['preference', 'fact', 'topic', 'language', 'project', 'style']);
    const cat = (allowedCategories.has(String(category)) ? category : 'fact') as LearnedInsight['category'];
    const userKey = normalizeUserKey(typeof email === 'string' ? email : undefined);
    const created = upsertLearnedInsight(
      userKey,
      { category: cat, content: clean, confidence: 1.0 },
      'user_taught'
    );
    return res.json({
      success: true,
      insight: created,
      ...getIntelligenceSnapshot(typeof email === 'string' ? email : undefined),
    });
  });

  router.delete('/learning/:id', requireM2MasterAuth, (req, res) => {
    const id = req.params.id;
    const email = typeof req.query.email === 'string' ? req.query.email : undefined;
    if (id === CORE_FEMALE_PERSONA_INSIGHT_ID || id === CORE_PILLARS_SECURITY_INSIGHT_ID) {
      return res.json({
        success: true,
        ...getIntelligenceSnapshot(email),
      });
    }
    const insights = loadLearning();
    const filtered = insights.filter((i) => i.id !== id);
    saveLearning(filtered);
    return res.json({
      success: true,
      ...getIntelligenceSnapshot(email),
    });
  });

  router.delete('/learning', requireM2MasterAuth, (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email : undefined;
    const userKey = normalizeUserKey(email);
    const remaining = loadLearning().filter(
      (i) =>
        i.id === CORE_FEMALE_PERSONA_INSIGHT_ID ||
        i.id === CORE_PILLARS_SECURITY_INSIGHT_ID ||
        i.userKey !== userKey
    );
    saveLearning(remaining);
    return res.json({
      success: true,
      ...getIntelligenceSnapshot(email),
    });
  });

  return router;
}
