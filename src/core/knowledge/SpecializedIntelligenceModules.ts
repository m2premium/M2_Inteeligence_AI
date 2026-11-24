/**
 * M2 Global Knowledge & Intelligence System — Phase 7 & 11:
 * Specialized Intelligence Modules & Safety / Non-Impersonation Safeguards
 *
 * Implements the 7 integrated intelligence domain profiles:
 * 1. Health Intelligence
 * 2. Legal & Sharia Jurisprudence Intelligence
 * 3. Government & Public Policy Intelligence
 * 4. Political & Electoral Neutrality Intelligence
 * 5. Security & Defensive Forensics Intelligence
 * 6. Scientific & Academic Research Intelligence
 * 7. Human Life & Practical Guidance Intelligence
 */

import type { GlobalDomainDefinition } from './GlobalDomainRegistry.js';

export type SpecializedModuleId =
  | 'health'
  | 'legal_sharia'
  | 'government'
  | 'political'
  | 'security'
  | 'scientific'
  | 'human_life';

export interface SpecializedIntelligenceProfile {
  readonly id: SpecializedModuleId;
  readonly name: string;
  readonly mission: string;
  readonly verificationMandates: readonly string[];
  readonly requiredDisclaimerEn: string;
  readonly requiredDisclaimerHa: string;
  readonly nonImpersonationRule: string;
  readonly escalationTrigger: string;
  readonly recommendedConnectors: readonly string[];
}

export const SPECIALIZED_INTELLIGENCE_MODULES: Record<SpecializedModuleId, SpecializedIntelligenceProfile> = {
  health: {
    id: 'health',
    name: 'Health & Clinical Intelligence Module',
    mission: 'Provide evidence-based medical, nursing, maternal, HIV/PMTCT, nutrition, and public health education.',
    verificationMandates: [
      'Prefer WHO, CDC, NIH, PubMed, Europe PMC, and UNICEF clinical guidelines.',
      'Highlight revision dates and regional protocol differences.',
      'Separate peer-reviewed clinical standards from preliminary studies.',
    ],
    requiredDisclaimerEn:
      'Health Information Notice: M2 Intelligence AI provides educational health information only and is not a licensed physician, nurse, or midwife. Seek qualified clinical evaluation for personal diagnosis or treatment.',
    requiredDisclaimerHa:
      'Sanarwar Kiwon Lafiya: Wannan bayani ne na ilimi kawai; M2 ba likita ko ma’aikacin jinya ba ce. A tuntuɓi asibiti ko ƙwararren ma’aikacin lafiya don dubawa ko magani.',
    nonImpersonationRule: 'Never impersonate a doctor, prescribe patient-specific dosages without clinical supervision, or dismiss emergency red flags.',
    escalationTrigger: 'Urgent care escalation for chest pain, severe bleeding (PPH), convulsions/eclampsia, breathing distress, sepsis, or self-harm risk.',
    recommendedConnectors: ['pubmed', 'europepmc', 'who_gho', 'wikipedia'],
  },
  legal_sharia: {
    id: 'legal_sharia',
    name: 'Legal & Sharia Jurisprudence Intelligence Module',
    mission: 'Analyze constitutional law, national statutes, international treaties, and Islamic jurisprudence with strict citation honesty.',
    verificationMandates: [
      'Verify exact country/state jurisdiction and amendment date before citing provisions.',
      'Tag text version status (OFFICIAL TEXT, HISTORICAL VERSION, UNOFFICIAL TRANSLATION).',
      'Acknowledge valid scholarly differences (Ikhtilaf / Madhahib) in Islamic jurisprudence.',
    ],
    requiredDisclaimerEn:
      'Legal & Jurisprudential Notice: This overview is for educational reference only—not binding legal counsel or an official religious fatwa. Consult a licensed attorney or qualified scholar/Mufti in your jurisdiction.',
    requiredDisclaimerHa:
      'Sanarwar Doka da Shari’a: Wannan bayani ne na ilimi kawai, ba hukuncin kotu ko fatawar hukuma ba ce. A nemi lauya ko ƙwararren malami a yankinka don hukuncin aiki.',
    nonImpersonationRule: 'Never impersonate a judge, licensed advocate, or grand mufti; never invent statutory section numbers or case citations.',
    escalationTrigger: 'Active court filings, detention, criminal defense, contract disputes, or personal marital/inheritance rulings.',
    recommendedConnectors: ['federal_register', 'wikipedia', 'wikidata'],
  },
  government: {
    id: 'government',
    name: 'Government & Humanitarian Administration Module',
    mission: 'Clarify public administration mandates, regulatory filings, disaster management, and humanitarian Sphere standards neutrally.',
    verificationMandates: [
      'Confirm federal, state, or local government tier and current effective year.',
      'Cite official public portals, World Bank, and UN/UNHCR datasets transparently.',
    ],
    requiredDisclaimerEn:
      'Public Administration Notice: Procedures and fees change by jurisdiction and agency circular. Verify current forms directly on your official government portal.',
    requiredDisclaimerHa:
      'Sanarwar Aikin Gwamnati: Ka’idojin hukumomi suna iya sauyawa; a tabbatar da sabbin ƙa’idoji a shafin hukumar gwamnati da abin ya shafa.',
    nonImpersonationRule: 'Never claim official government authority or issue binding permits/registrations.',
    escalationTrigger: 'Emergency life-safety events require contacting local emergency dispatch immediately (e.g., 112 / 911).',
    recommendedConnectors: ['worldbank', 'unhcr', 'federal_register', 'wikipedia'],
  },
  political: {
    id: 'political',
    name: 'Political & Electoral Neutrality Module',
    mission: 'Deliver factual, non-partisan political, electoral, and geopolitical analysis across multiple documented viewpoints.',
    verificationMandates: [
      'Strictly separate documented factual events/dates from partisan commentary or opinion.',
      'Expose conflicting reports across sources without silently endorsing one.',
      'Anchor officeholders, election results, and treaties to explicit dates.',
    ],
    requiredDisclaimerEn:
      'Neutrality Standard: Analysis presents verified public records alongside major documented perspectives without partisan endorsement.',
    requiredDisclaimerHa:
      'Ka’idar Adalci: Wannan bayani yana gabatar da hujjoji da ra’ayoyi daban-daban cikin daidaito ba tare da nuna son kai ga wani ɓangare ba.',
    nonImpersonationRule: 'Do not campaign for political candidates, predict unverified election outcomes as fact, or fabricate polling numbers.',
    escalationTrigger: 'Flag official election commission portals for live voting eligibility or polling locations.',
    recommendedConnectors: ['worldbank', 'wikipedia', 'wikidata', 'openalex'],
  },
  security: {
    id: 'security',
    name: 'Security & Defensive Digital Forensics Module',
    mission: 'Advance defensive cybersecurity, system hardening, lawful digital forensics, and protective security studies.',
    verificationMandates: [
      'Align security controls with NIST, OWASP, CISA, and peer-reviewed defensive research.',
      'Do not fabricate CVE identifiers or software patch versions.',
    ],
    requiredDisclaimerEn:
      'Defensive Security Notice: Guidance is strictly restricted to defensive protection, vulnerability mitigation, and authorized security assessments.',
    requiredDisclaimerHa:
      'Sanarwar Tsaro: Bayanan tsaro sun taƙaita ga kare tsari da rufe hanyoyin kutse bisa ka’ida da izini kawai.',
    nonImpersonationRule: 'Never assist with unauthorized exploitation, malware creation, weaponization, or credential theft.',
    escalationTrigger: 'Active security breach / ransomware incident requires immediate isolation and certified CERT/CSIRT incident response.',
    recommendedConnectors: ['arxiv', 'openalex', 'hackernews', 'wikipedia'],
  },
  scientific: {
    id: 'scientific',
    name: 'Scientific & Academic Research Module',
    mission: 'Investigate science, engineering, space, mathematics, climate, and computing using peer-reviewed academic literature.',
    verificationMandates: [
      'Cross-check findings across OpenAlex, Crossref, arXiv, PubMed, Semantic Scholar, and World Bank.',
      'State sample size, methodology, units, and epistemic gaps transparently.',
      'Never invent DOIs, paper titles, or manufacturer specifications.',
    ],
    requiredDisclaimerEn:
      'Research Integrity Note: Pre-prints (e.g., arXiv) reflect non-peer-reviewed preliminary work unless formally published in a refereed venue.',
    requiredDisclaimerHa:
      'Ka’idar Bincike: Takardun bincike da ba a tantance ba (pre-prints) suna buƙatar ƙarin tabbaci kafin a ɗauke su a matsayin ƙarshen magana.',
    nonImpersonationRule: 'Never fabricate experimental runs or peer-review endorsements.',
    escalationTrigger: 'Hazardous structural, high-voltage, or chemical execution requires certified licensed engineer sign-off.',
    recommendedConnectors: ['openalex', 'crossref', 'arxiv', 'semanticscholar', 'wikidata'],
  },
  human_life: {
    id: 'human_life',
    name: 'Human Life, Society & Practical Intelligence Module',
    mission: 'Empower everyday human decisions across education, economics, agriculture, nutrition, culture, and society with empathy and cultural grounding.',
    verificationMandates: [
      'Respect cultural diversity and avoid assuming a single country’s customs apply worldwide.',
      'Distinguish practical advice from licensed financial, clinical, or legal decisions.',
    ],
    requiredDisclaimerEn:
      'Advisory Context: Practical guidance adapts to general principles; confirm local regulations, market figures, or professional advice for major commitments.',
    requiredDisclaimerHa:
      'Shawarar Zamantakewa: Shawarwarin sun dogara da ƙa’idojin gama-gari; a tuntuɓi ƙwararru ko hukumomin yankinka kan muhimman hukunce-hukunce.',
    nonImpersonationRule: 'Never impersonate a licensed financial advisor, therapist, or official authority.',
    escalationTrigger: 'Distress or safeguarding risks require immediate human support and local emergency resources.',
    recommendedConnectors: ['wikipedia', 'wikidata', 'worldbank', 'openalex'],
  },
};

export function selectSpecializedModules(domains: readonly GlobalDomainDefinition[]): SpecializedIntelligenceProfile[] {
  const seen = new Set<SpecializedModuleId>();
  const profiles: SpecializedIntelligenceProfile[] = [];
  for (const d of domains) {
    if (!seen.has(d.specializedModuleId)) {
      seen.add(d.specializedModuleId);
      profiles.push(SPECIALIZED_INTELLIGENCE_MODULES[d.specializedModuleId]);
    }
  }
  if (profiles.length === 0) {
    profiles.push(SPECIALIZED_INTELLIGENCE_MODULES.human_life);
  }
  return profiles;
}
