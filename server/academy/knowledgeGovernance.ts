/**
 * M2 Universal Knowledge Academy Governance, Unified Index, Chat Grounding Addon
 * and Safe Knowledge Update & Rollback Workflow.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import { requireM2MasterAuth } from '../masterAuth.ts';
import {
  buildLanguageSentenceTemplate,
  evaluateLanguageExercise,
  GLOBAL_LANGUAGE_CATALOG,
  HAUSA_DIALECTS,
  HAUSA_GRAMMAR_MODULES,
  HAUSA_LEXICON,
  HAUSA_NATURAL_CONVERSATION_GUIDE,
  HAUSA_SCRIPTS,
  LANGUAGE_EXERCISES,
} from './languageAcademy.ts';
import { findRelevantTechnicalGuidance, TECHNICAL_DOMAINS } from './technicalKnowledge.ts';
import { CONSTITUTION_LIBRARY, LEGAL_LIBRARY_DISCLAIMER } from './lawLibrary.ts';
import {
  buildOfficeAcademyPromptAddon,
  EXCEL_FORMULAS_CATALOG,
  OFFICE_APP_GUIDES,
  searchOfficeKnowledge,
  type OfficeAppId,
} from './officeKnowledge.ts';
import {
  buildHealthAcademyPromptAddon,
  CLINICAL_SAFETY_DISCLAIMER,
  HEALTH_KNOWLEDGE_MODULES,
  IMMUNIZATION_SCHEDULE_CATALOG,
  searchHealthKnowledge,
  type HealthDomainCategory,
} from './healthMedicalKnowledge.ts';
import {
  buildSoftwareAcademyPromptAddon,
  searchSoftwareKnowledge,
  SOFTWARE_PATTERNS_CATALOG,
  SOFTWARE_PLATFORM_GUIDES,
  type SoftwarePlatformId,
} from './softwareDevelopmentKnowledge.ts';
import type {
  AcademyDomain,
  AcademySearchHit,
  KnowledgeProvenance,
  SafeKnowledgeUpdateProposal,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data/intelligence');
const ACADEMY_UPDATES_FILE = path.join(DATA_DIR, 'academy_updates.json');

interface AcademyUpdatesStore {
  updatedAt: number;
  proposals: SafeKnowledgeUpdateProposal[];
  notes: Record<string, { content: string; version: string; updatedAt: number; provenance: KnowledgeProvenance }>;
}

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadUpdatesStore(): AcademyUpdatesStore {
  ensureDir();
  if (!fs.existsSync(ACADEMY_UPDATES_FILE)) {
    return { updatedAt: Date.now(), proposals: [], notes: {} };
  }
  try {
    const raw = fs.readFileSync(ACADEMY_UPDATES_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AcademyUpdatesStore>;
    return {
      updatedAt: parsed.updatedAt || Date.now(),
      proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [],
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
    };
  } catch {
    return { updatedAt: Date.now(), proposals: [], notes: {} };
  }
}

function saveUpdatesStore(store: AcademyUpdatesStore): void {
  ensureDir();
  store.updatedAt = Date.now();
  fs.writeFileSync(ACADEMY_UPDATES_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function scoreMatch(query: string, surface: string): number {
  const words = (query || '')
    .toLowerCase()
    .split(/[^a-z0-9\u00c0-\u024f]+/)
    .filter((w) => w.length >= 2);
  if (words.length === 0) return 0;
  const hay = (surface || '').toLowerCase();
  let score = 0;
  for (const w of words) {
    if (hay.includes(w)) score += 1;
  }
  return score;
}

export function searchUniversalAcademy(query: string, domainFilter?: AcademyDomain): AcademySearchHit[] {
  const hits: AcademySearchHit[] = [];

  if (!domainFilter || domainFilter === 'language') {
    for (const d of HAUSA_DIALECTS) {
      const score = scoreMatch(query, `${d.name} ${d.region} ${d.phonologicalNotes} ${d.vocabularyContrast}`);
      if (!query || score > 0) {
        hits.push({
          domain: 'language',
          id: d.id,
          title: d.name,
          subtitle: `Hausa Dialect · ${d.region}`,
          summary: `${d.phonologicalNotes} Example: ${d.pronounExample}`,
          provenance: d.provenance,
          relevanceScore: query ? score : 1,
        });
      }
    }
    for (const g of HAUSA_GRAMMAR_MODULES) {
      const score = scoreMatch(query, `${g.title} ${g.hausaTitle} ${g.explanation} ${g.rules.join(' ')}`);
      if (!query || score > 0) {
        hits.push({
          domain: 'language',
          id: g.id,
          title: g.title,
          subtitle: `Hausa Grammar · ${g.hausaTitle}`,
          summary: g.explanation,
          provenance: g.provenance,
          relevanceScore: query ? score : 1,
        });
      }
    }
  }

  if (!domainFilter || domainFilter === 'technical') {
    for (const t of TECHNICAL_DOMAINS) {
      const score = scoreMatch(
        query,
        `${t.title} ${t.summary} ${t.mandatorySafetyWarnings.join(' ')} ${t.diagnosticWorkflow.join(' ')}`
      );
      if (!query || score > 0) {
        hits.push({
          domain: 'technical',
          id: t.id,
          title: `[Domain ${t.domainCode}] ${t.title}`,
          subtitle: `${t.domainId} · ${t.mandatorySafetyWarnings.length} safety guards`,
          summary: t.summary,
          provenance: t.provenance,
          relevanceScore: query ? score : 1,
        });
      }
    }
  }

  if (!domainFilter || domainFilter === 'law') {
    for (const c of CONSTITUTION_LIBRARY) {
      const score = scoreMatch(
        query,
        `${c.country} ${c.title} ${c.overview} ${c.chaptersOrParts.map((p) => `${p.sectionRef} ${p.heading} ${p.summary}`).join(' ')}`
      );
      if (!query || score > 0) {
        hits.push({
          domain: 'law',
          id: c.id,
          title: c.title,
          subtitle: `${c.country} · ${c.versionStatus} (${c.amendedThrough})`,
          summary: c.overview,
          provenance: c.provenance,
          relevanceScore: query ? score : 1,
        });
      }
    }
  }

  if (!domainFilter || domainFilter === 'office') {
    const officeRes = searchOfficeKnowledge(query);
    for (const g of officeRes.guides) {
      const score = query
        ? Math.max(
            1,
            scoreMatch(
              query,
              `${g.title} ${g.hausaTitle} ${g.summary} ${g.coreModules.map((m) => `${m.topic} ${m.details}`).join(' ')}`
            )
          )
        : 1;
      hits.push({
        domain: 'office',
        id: g.id,
        title: g.title,
        subtitle: `MS Office Suite · ${g.hausaTitle}`,
        summary: g.summary,
        provenance: g.provenance,
        relevanceScore: score + 2,
      });
    }
    for (const f of officeRes.formulas.slice(0, query ? 12 : 6)) {
      const score = query
        ? Math.max(2, scoreMatch(query, `${f.name} ${f.category} ${f.syntax} ${f.purposeEn} ${f.purposeHa}`))
        : 1;
      hits.push({
        domain: 'office',
        id: `excel-${f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title: `Excel Formula: ${f.name} (${f.category})`,
        subtitle: `${f.syntax} · Example: ${f.example}`,
        summary: `${f.purposeEn} (${f.purposeHa})`,
        provenance: OFFICE_APP_GUIDES[0].provenance,
        relevanceScore: score,
      });
    }
  }

  if (!domainFilter || domainFilter === 'health') {
    const healthRes = searchHealthKnowledge(query);
    for (const m of healthRes.modules) {
      const score = query
        ? Math.max(
            2,
            scoreMatch(
              query,
              `${m.title} ${m.hausaTitle} ${m.summaryEn} ${m.summaryHa} ${m.keyProtocols
                .map((k) => `${k.topic} ${k.details}`)
                .join(' ')}`
            )
          )
        : 1;
      hits.push({
        domain: 'health',
        id: m.id,
        title: m.title,
        subtitle: `Clinical & Maternal Academy · ${m.hausaTitle}`,
        summary: `${m.summaryEn} (${m.summaryHa})`,
        provenance: m.provenance,
        relevanceScore: score + 2,
      });
    }
    for (const s of healthRes.schedule.slice(0, query ? 8 : 4)) {
      const score = query
        ? Math.max(1, scoreMatch(query, `${s.ageGroup} ${s.vaccines} ${s.targetDiseases} ${s.hausaNote}`))
        : 1;
      hits.push({
        domain: 'health',
        id: `imm-${s.ageGroup.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title: `Immunization Schedule: ${s.ageGroup}`,
        subtitle: `${s.vaccines} · ${s.routeAndSite}`,
        summary: `${s.targetDiseases} (${s.hausaNote})`,
        provenance: HEALTH_KNOWLEDGE_MODULES[HEALTH_KNOWLEDGE_MODULES.length - 1].provenance,
        relevanceScore: score,
      });
    }
  }

  if (!domainFilter || domainFilter === 'software') {
    const swRes = searchSoftwareKnowledge(query);
    for (const g of swRes.guides) {
      const score = query
        ? Math.max(
            2,
            scoreMatch(
              query,
              `${g.title} ${g.hausaTitle} ${g.summaryEn} ${g.summaryHa} ${g.primaryLanguagesAndStacks.join(' ')}`
            )
          )
        : 1;
      hits.push({
        domain: 'software',
        id: g.id,
        title: g.title,
        subtitle: `Software & App Dev · ${g.hausaTitle}`,
        summary: `${g.summaryEn} (${g.summaryHa})`,
        provenance: g.provenance,
        relevanceScore: score + 2,
      });
    }
    for (const p of swRes.patterns.slice(0, query ? 8 : 4)) {
      const score = query
        ? Math.max(1, scoreMatch(query, `${p.title} ${p.language} ${p.purposeEn} ${p.purposeHa}`))
        : 1;
      hits.push({
        domain: 'software',
        id: p.id,
        title: `${p.language}: ${p.title}`,
        subtitle: p.architectureFlow,
        summary: `${p.purposeEn} (${p.purposeHa})`,
        provenance: SOFTWARE_PLATFORM_GUIDES[0].provenance,
        relevanceScore: score,
      });
    }
  }

  return hits.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, 26);
}

/**
 * Safe Knowledge Update Workflow (propose -> preview -> M2 Master apply -> rollback).
 * Never overwrites official constitution or technical texts silently.
 */
export function proposeKnowledgeUpdate(input: {
  domain: AcademyDomain;
  targetId: string;
  title: string;
  summary: string;
  content: string;
  source: string;
  proposedBy: string;
}): SafeKnowledgeUpdateProposal {
  const store = loadUpdatesStore();
  const prevNote = store.notes[input.targetId];
  const now = Date.now();
  const id = `kupd-${now}-${crypto.randomBytes(3).toString('hex')}`;
  const checksumSha256 = crypto
    .createHash('sha256')
    .update(`${input.domain}:${input.targetId}:${input.content}`)
    .digest('hex');

  const proposal: SafeKnowledgeUpdateProposal = {
    id,
    domain: input.domain,
    targetId: input.targetId.slice(0, 80),
    title: input.title.trim().slice(0, 140),
    summary: input.summary.trim().slice(0, 400),
    proposedPatch: {
      content: input.content.trim().slice(0, 4000),
      version: `patch-${new Date(now).toISOString().slice(0, 10)}`,
    },
    previousSnapshot: prevNote
      ? { content: prevNote.content, version: prevNote.version }
      : { content: null, version: 'baseline-1.0.0' },
    provenance: {
      source: input.source.trim().slice(0, 180) || 'M2 Knowledge Governance Proposal',
      authorOrPublisher: input.proposedBy || 'M2 Master',
      date: new Date(now).toISOString().slice(0, 10),
      language: 'en / ha',
      license: 'Supervised Verified Addendum',
      verificationStatus: 'COMMUNITY_REVIEWED',
      version: `patch-${new Date(now).toISOString().slice(0, 10)}`,
      originalReference: input.source.trim().slice(0, 180) || 'Supervised Knowledge Addendum',
    },
    status: 'PENDING_REVIEW',
    proposedBy: input.proposedBy || 'M2 Master',
    proposedAt: now,
    checksumSha256,
  };

  store.proposals.unshift(proposal);
  store.proposals = store.proposals.slice(0, 100);
  saveUpdatesStore(store);
  return proposal;
}

export function approveAndApplyKnowledgeUpdate(
  proposalId: string,
  operatorName: string
): { success: boolean; error?: string; proposal?: SafeKnowledgeUpdateProposal } {
  const store = loadUpdatesStore();
  const proposal = store.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    return { success: false, error: `Knowledge update proposal '${proposalId}' not found.` };
  }
  if (proposal.status !== 'PENDING_REVIEW') {
    return { success: false, error: `Proposal '${proposalId}' is in status '${proposal.status}', cannot apply.` };
  }

  const now = Date.now();
  const patchContent = String(proposal.proposedPatch.content || '');
  const patchVersion = String(proposal.proposedPatch.version || 'patched');
  store.notes[proposal.targetId] = {
    content: patchContent,
    version: patchVersion,
    updatedAt: now,
    provenance: proposal.provenance,
  };

  proposal.status = 'APPLIED';
  proposal.appliedAt = now;
  proposal.appliedBy = operatorName || 'M2 Master';
  saveUpdatesStore(store);
  return { success: true, proposal };
}

export function rollbackKnowledgeUpdate(
  proposalId: string,
  operatorName: string
): { success: boolean; error?: string; proposal?: SafeKnowledgeUpdateProposal } {
  const store = loadUpdatesStore();
  const proposal = store.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    return { success: false, error: `Knowledge update proposal '${proposalId}' not found.` };
  }
  if (proposal.status !== 'APPLIED') {
    return { success: false, error: `Only APPLIED proposals can be rolled back (current: ${proposal.status}).` };
  }

  const prevContent = proposal.previousSnapshot?.content;
  if (typeof prevContent === 'string' && prevContent.length > 0) {
    store.notes[proposal.targetId] = {
      content: prevContent,
      version: String(proposal.previousSnapshot.version || 'baseline-1.0.0'),
      updatedAt: Date.now(),
      provenance: proposal.provenance,
    };
  } else {
    delete store.notes[proposal.targetId];
  }

  proposal.status = 'ROLLED_BACK';
  proposal.rolledBackAt = Date.now();
  proposal.rolledBackBy = operatorName || 'M2 Master';
  saveUpdatesStore(store);
  return { success: true, proposal };
}

/**
 * Injects concise Academy context into live chat turns when the user asks about
 * Hausa grammar/dialects, hazardous technical troubleshooting, or Nigeria 1999 CFRN / law.
 */
export function buildAcademyContextAddon(prompt: string): string {
  const q = (prompt || '').trim();
  if (!q) return '';
  const blocks: string[] = [];

  if (/\b(hausa|boko|ajami|sakkwatanci|kananci|zazzaganci|katsinanci|ɓ|ɗ|ƙ|ƴ|iso\s*639|glottolog|dialect|grammar|ina|yaya|menene|minene|yawwa|yauwa|sannu|nagode|madalla|turanci)\b/i.test(q)) {
    blocks.push(
      `UNIVERSAL LANGUAGE ACADEMY (NATIVE HAUSA CONVERSATIONAL FLUENCY):
- Sound like a warm, fluent native Northern Nigerian Hausa woman ("Ni ce M2 Intelligence AI", fem "ta/tana", proper Boko hooked letters ɓ, ɗ, ƙ, ƴ).
- NEVER translate stiff English AI clichés word-for-word (avoid "Ina farin cikin taimaka maka", "Wannan tambaya ce mai kyau", "Bugu da ƙari, yana da muhimmanci a lura") and NEVER start with or say "To madalla" / "To, madalla".
- Always open/acknowledge with "Ok Master" (or "Ok M2 my Master" when something special or important comes up), and use natural spoken connectors ("Yauwa", "Wato...", "Bari mu duba...", "Ka ga yadda abin yake...", "Kar ka/ki damu", "Ko ba haka ba?") and seamless technical code-switching ("duba error ɗin", "a cikin settings") so the conversation flows naturally.`
    );
  }

  const techMatch = findRelevantTechnicalGuidance(q);
  if (techMatch) {
    blocks.push(
      `UNIVERSAL TECHNICAL ACADEMY [Domain ${techMatch.domainCode} — ${techMatch.title}]:\nMandatory Safety Warnings:\n${techMatch.mandatorySafetyWarnings
        .map((w) => `- ${w}`)
        .join('\n')}\nPolicy: ${techMatch.noFabricationPolicyNote}`
    );
  }

  if (/\b(1999\s+constitution|cfrn|section\s+(?:33|34|35|36|37|38|39|40|41|42|43|44|46|14|80|130|230|285)|fundamental\s+rights|5th\s+alteration|fifth\s+alteration|electoral\s+act\s+2022|tsarin\s+mulki|national\s+assembly|inec)\b/i.test(q)) {
    const ng = CONSTITUTION_LIBRARY[0];
    blocks.push(
      `GLOBAL CONSTITUTION & LAW LIBRARY (${ng.country} — Status: ${ng.versionStatus}, ${ng.amendedThrough}):\n${ng.overview}\nMandatory Disclaimer: Include educational legal reference disclaimer and clearly state version status (${ng.versionStatus}) rather than offering binding legal counsel.`
    );
  }

  const officeAddon = buildOfficeAcademyPromptAddon(q);
  if (officeAddon) {
    blocks.push(officeAddon);
  }

  const healthAddon = buildHealthAcademyPromptAddon(q);
  if (healthAddon) {
    blocks.push(healthAddon);
  }

  const softwareAddon = buildSoftwareAcademyPromptAddon(q);
  if (softwareAddon) {
    blocks.push(softwareAddon);
  }

  return blocks.length > 0 ? `\n\n${blocks.join('\n\n')}` : '';
}

export function createAcademyRouter(): express.Router {
  const router = express.Router();

  router.get('/overview', (_req, res) => {
    const store = loadUpdatesStore();
    return res.json({
      success: true,
      academyVersion: '1.3.0',
      counts: {
        hausaDialects: HAUSA_DIALECTS.length,
        hausaGrammarModules: HAUSA_GRAMMAR_MODULES.length,
        hausaLexicon: HAUSA_LEXICON.length,
        languageExercises: LANGUAGE_EXERCISES.length,
        globalLanguagesCatalog: GLOBAL_LANGUAGE_CATALOG.length,
        technicalDomains: TECHNICAL_DOMAINS.length,
        constitutionEntries: CONSTITUTION_LIBRARY.length,
        officeGuides: OFFICE_APP_GUIDES.length,
        excelFormulas: EXCEL_FORMULAS_CATALOG.length,
        healthModules: HEALTH_KNOWLEDGE_MODULES.length,
        immunizationEntries: IMMUNIZATION_SCHEDULE_CATALOG.length,
        softwareGuides: SOFTWARE_PLATFORM_GUIDES.length,
        softwarePatterns: SOFTWARE_PATTERNS_CATALOG.length,
        knowledgeUpdateProposals: store.proposals.length,
      },
      highlights: [
        'Hausa Priority Mastery (Kananci, Sakkwatanci, Katsinanci, Zazzaganci, Hadejiyanci + Boko/Ajami)',
        'Principal Software & Multi-Platform App Engineering (Web, Android, iOS, Flutter/RN, Backend/DB, Desktop/Embedded & AI/DevOps)',
        '8 Technical & Engineering Domains (A–H) with mandatory PPE/LOTO warnings',
        'Nigeria 1999 CFRN (1st–5th Alterations) + Global Comparative Constitutional Library',
        `Complete Microsoft Office Suite (${EXCEL_FORMULAS_CATALOG.length}+ Excel Formulas, Word, PowerPoint, Outlook, Access, OneNote & Microsoft 365)`,
        'Clinical, Maternal & Public Health Academy (Complete HIV/AIDS, PMTCT, ANC/PNC, Operating Theatre, Labor/Delivery, Breastfeeding & EPI Immunization)',
      ],
    });
  });

  router.get('/languages', (_req, res) => {
    return res.json({
      success: true,
      priorityLanguage: 'Hausa (ha / hau / haus1257)',
      dialects: HAUSA_DIALECTS,
      scripts: HAUSA_SCRIPTS,
      grammarModules: HAUSA_GRAMMAR_MODULES,
      lexicon: HAUSA_LEXICON,
      naturalConversationGuide: HAUSA_NATURAL_CONVERSATION_GUIDE,
      exercises: LANGUAGE_EXERCISES.map(({ correctAnswer: _hidden, ...rest }) => rest),
      globalCatalog: GLOBAL_LANGUAGE_CATALOG,
    });
  });

  router.post('/languages/exercise', (req, res) => {
    const { exerciseId, answer, sentenceRequest } = req.body || {};
    if (sentenceRequest && typeof sentenceRequest === 'object') {
      const built = buildLanguageSentenceTemplate(
        sentenceRequest.subjectKey || 'ni',
        sentenceRequest.tense || 'present',
        sentenceRequest.verbPhrase || 'karatu'
      );
      return res.json({ success: true, sentence: built });
    }
    const result = evaluateLanguageExercise(String(exerciseId || ''), String(answer || ''));
    if (!result.found) {
      return res.status(404).json({ success: false, error: 'Language exercise not found.' });
    }
    return res.json({ success: true, ...result });
  });

  router.get('/technical', (req, res) => {
    const domain = typeof req.query.domain === 'string' ? req.query.domain.trim().toLowerCase() : '';
    const domains = domain
      ? TECHNICAL_DOMAINS.filter((d) => d.domainId === domain || d.domainCode.toLowerCase() === domain)
      : TECHNICAL_DOMAINS;
    return res.json({
      success: true,
      totalDomains: TECHNICAL_DOMAINS.length,
      domains,
      safetyPolicy: 'Mandatory PPE, LOTO, and zero fabricated manufacturer specifications.',
    });
  });

  router.get('/law', (req, res) => {
    const country = typeof req.query.country === 'string' ? req.query.country.trim().toLowerCase() : '';
    const entries = country
      ? CONSTITUTION_LIBRARY.filter((c) => c.country.toLowerCase().includes(country))
      : CONSTITUTION_LIBRARY;
    return res.json({
      success: true,
      disclaimer: LEGAL_LIBRARY_DISCLAIMER,
      totalEntries: CONSTITUTION_LIBRARY.length,
      entries,
    });
  });

  router.get('/office', (req, res) => {
    const appRaw = typeof req.query.app === 'string' ? req.query.app.trim().toLowerCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const allowedApps = new Set<OfficeAppId>(['excel', 'word', 'powerpoint', 'outlook', 'access', 'onenote', 'm365']);
    const appFilter = allowedApps.has(appRaw as OfficeAppId) ? (appRaw as OfficeAppId) : undefined;
    const { formulas, guides } = searchOfficeKnowledge(q, appFilter);
    const categories = Array.from(new Set(EXCEL_FORMULAS_CATALOG.map((f) => f.category)));
    return res.json({
      success: true,
      totalFormulas: EXCEL_FORMULAS_CATALOG.length,
      totalGuides: OFFICE_APP_GUIDES.length,
      categories,
      formulas,
      guides,
    });
  });

  router.get('/health', (req, res) => {
    const categoryRaw = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const allowedCategories = new Set<HealthDomainCategory>([
      'hiv_aids',
      'pmtct_anc_pnc',
      'maternal_surgery_theatre',
      'breastfeeding_nutrition',
      'immunization_vaccines',
    ]);
    const categoryFilter = allowedCategories.has(categoryRaw as HealthDomainCategory)
      ? (categoryRaw as HealthDomainCategory)
      : undefined;
    const { modules, schedule } = searchHealthKnowledge(q, categoryFilter);
    return res.json({
      success: true,
      disclaimer: CLINICAL_SAFETY_DISCLAIMER,
      totalModules: HEALTH_KNOWLEDGE_MODULES.length,
      totalScheduleEntries: IMMUNIZATION_SCHEDULE_CATALOG.length,
      modules,
      schedule,
    });
  });

  router.get('/software', (req, res) => {
    const platformRaw = typeof req.query.platform === 'string' ? req.query.platform.trim().toLowerCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const allowedPlatforms = new Set<SoftwarePlatformId>([
      'web',
      'android',
      'ios',
      'cross_platform',
      'backend_db',
      'desktop_embedded',
      'ai_devops_security',
    ]);
    const platformFilter = allowedPlatforms.has(platformRaw as SoftwarePlatformId)
      ? (platformRaw as SoftwarePlatformId)
      : undefined;
    const { guides, patterns } = searchSoftwareKnowledge(q, platformFilter);
    return res.json({
      success: true,
      totalGuides: SOFTWARE_PLATFORM_GUIDES.length,
      totalPatterns: SOFTWARE_PATTERNS_CATALOG.length,
      guides,
      patterns,
    });
  });

  router.get('/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const domainRaw = typeof req.query.domain === 'string' ? req.query.domain.trim().toLowerCase() : '';
    const domainFilter =
      domainRaw === 'language' ||
      domainRaw === 'technical' ||
      domainRaw === 'law' ||
      domainRaw === 'office' ||
      domainRaw === 'health' ||
      domainRaw === 'software'
        ? (domainRaw as AcademyDomain)
        : undefined;
    const hits = searchUniversalAcademy(q, domainFilter);
    return res.json({
      success: true,
      query: q,
      domain: domainFilter || 'all',
      count: hits.length,
      hits,
    });
  });

  router.get('/updates', (_req, res) => {
    const store = loadUpdatesStore();
    return res.json({
      success: true,
      proposals: store.proposals,
      appliedNotes: store.notes,
      governanceRule:
        'Safe Knowledge Update Workflow: Propose -> Preview & Checksum -> Supervised M2 Master Apply -> Snapshot Rollback.',
    });
  });

  router.post('/updates/propose', requireM2MasterAuth, (req, res) => {
    const { domain, targetId, title, summary, content, source, proposedBy } = req.body || {};
    if (
      (domain !== 'language' &&
        domain !== 'technical' &&
        domain !== 'law' &&
        domain !== 'office' &&
        domain !== 'health' &&
        domain !== 'software') ||
      typeof targetId !== 'string' ||
      !targetId.trim() ||
      typeof content !== 'string' ||
      content.trim().length < 10
    ) {
      return res.status(400).json({
        success: false,
        error: 'Valid domain (language|technical|law|office|health|software), targetId, and content (>=10 chars) are required.',
      });
    }
    const proposal = proposeKnowledgeUpdate({
      domain,
      targetId: targetId.trim(),
      title: typeof title === 'string' && title.trim() ? title : `Update to ${targetId}`,
      summary: typeof summary === 'string' ? summary : 'Verified academy addendum',
      content,
      source: typeof source === 'string' ? source : 'M2 Master Verified Update',
      proposedBy: typeof proposedBy === 'string' ? proposedBy : 'M2 Master',
    });
    return res.status(201).json({ success: true, proposal });
  });

  router.post('/updates/apply', requireM2MasterAuth, (req, res) => {
    const proposalId = typeof req.body?.proposalId === 'string' ? req.body.proposalId.trim() : '';
    const result = approveAndApplyKnowledgeUpdate(proposalId, 'M2 Master');
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, proposal: result.proposal });
  });

  router.post('/updates/rollback', requireM2MasterAuth, (req, res) => {
    const proposalId = typeof req.body?.proposalId === 'string' ? req.body.proposalId.trim() : '';
    const result = rollbackKnowledgeUpdate(proposalId, 'M2 Master');
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, proposal: result.proposal });
  });

  return router;
}
