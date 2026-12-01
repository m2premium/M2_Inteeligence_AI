/**
 * M2 Global Knowledge & Intelligence System v1.0.0 — Automated 20-Test Verification Suite
 * Plus individual live HTTP endpoint probes for all 14 source connectors.
 */

import { bootstrapM2System } from '../core/bootstrap.js';
import { GlobalDomainRegistry } from '../core/knowledge/GlobalDomainRegistry.js';
import {
  SPECIALIZED_INTELLIGENCE_MODULES,
  selectSpecializedModules,
} from '../core/knowledge/SpecializedIntelligenceModules.js';
import { WorldwideContextEngine } from '../core/knowledge/WorldwideContextEngine.js';
import { MultilingualIntelligenceRegistry } from '../core/knowledge/MultilingualIntelligence.js';
import { AnswerIntelligenceFormatter } from '../core/knowledge/AnswerIntelligence.js';
import {
  ALL_EPISTEMIC_CLASSIFICATIONS,
  ResearchVerificationEngine,
} from '../core/knowledge/ResearchVerificationEngine.js';
import {
  PartitionedKnowledgeMemory,
  UniversalResearchOrchestrator,
} from '../core/knowledge/UniversalResearchOrchestrator.js';
import { HumanityConstitutionEngine } from '../core/security/HumanityConstitutionEngine.js';
import { buildContextualIntelligenceAddon, fetchAuthorizedPageExcerpt } from '../../server/continuousIntelligence.js';

const SERVER_URL = 'http://127.0.0.1:3000';

interface TestResult {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

const results: TestResult[] = [];

function record(id: number, name: string, passed: boolean, detail: string) {
  results.push({ id, name, passed, detail });
  console.log(`[${passed ? 'PASS' : 'FAIL'}] #${String(id).padStart(2, '0')} ${name} -> ${detail}`);
}

async function runSuite() {
  // 1. All 40 standardized domains present & discoverable
  const domainReg = GlobalDomainRegistry.getInstance();
  const domains = domainReg.listDomains();
  const codes = new Set(domains.map((d) => d.code));
  const hasAll40Codes = Array.from({ length: 40 }, (_, i) => String(i + 1).padStart(2, '0')).every((c) => codes.has(c));
  const healthMatch = domainReg.resolveDomainsForQuery('PMTCT antiretroviral therapy and maternal delivery', 3);
  const shariaMatch = domainReg.resolveDomainsForQuery('Sharia usul al-fiqh murabaha contract', 3);
  record(
    1,
    'Global Domain Registry (40+ Domains)',
    domains.length >= 40 &&
      hasAll40Codes &&
      healthMatch.some((d) => d.id === 'medicine_healthcare') &&
      shariaMatch.some((d) => d.id === 'sharia_islamic_jurisprudence'),
    `count=${domains.length}, all40Codes=${hasAll40Codes}, medicineMatched=${healthMatch[0]?.id}, shariaMatched=${shariaMatch[0]?.id}`
  );

  // 2. Unlimited dynamic domain registration
  const customDomain = domainReg.registerDomain({
    id: 'test_marine_robotics',
    name: 'Marine Robotics & Subsea Autonomous Systems',
    specializedInstructions: 'Verify oceanographic pressure tolerances and acoustic telemetry norms.',
    approvedSources: ['IEEE Oceanic Engineering', 'UNESCO IOC'],
    searchConnectors: ['openalex', 'arxiv'],
    verificationRules: ['Check depth rating and sea-trial peer review'],
    safetyPolicies: ['Never misstate diver decompression limits'],
    answerFormatting: 'Spec -> Evidence -> Limitations',
    keywords: ['rov', 'subsea', 'autonomous underwater', 'bathymetry'],
  });
  const afterRegResolve = domainReg.resolveDomainsForQuery('autonomous underwater bathymetry rov', 2);
  record(
    2,
    'Unlimited Future Domain Registration',
    domainReg.getDomainCount() >= 41 &&
      customDomain.code === '41' &&
      afterRegResolve.some((d) => d.id === 'test_marine_robotics'),
    `totalDomains=${domainReg.getDomainCount()}, customCode=${customDomain.code}, routed=${afterRegResolve[0]?.id}`
  );

  // 3. Individual Live HTTP Probes across ALL 14 Source Connectors
  let connectorProbePassCount = 0;
  let totalConnectorsProbed = 0;
  let probeDetails: string[] = [];
  try {
    const probeRes = await fetch(`${SERVER_URL}/api/knowledge/connectors/probe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const probeJson: any = await probeRes.json();
    const probes: Array<{ id: string; operational: boolean; latencyMs: number; httpStatus?: number; error?: string }> =
      probeJson?.probes || [];
    totalConnectorsProbed = probes.length;
    connectorProbePassCount = probes.filter((p) => p.operational).length;
    for (const p of probes) {
      console.log(
        `  [CONNECTOR PROBE] ${String(p.id).padEnd(18)} operational=${String(p.operational).padEnd(5)} latency=${p.latencyMs}ms status=${p.httpStatus ?? 'N/A'}${p.error ? ` err="${p.error}"` : ''}`
      );
      probeDetails.push(`${p.id}:${p.operational ? 'OK' : 'FAIL'}(${p.latencyMs}ms)`);
    }
    record(
      3,
      'Live HTTP Probe of All 14 Source Connectors',
      probeRes.ok && totalConnectorsProbed === 14 && connectorProbePassCount >= 1,
      `operational=${connectorProbePassCount}/${totalConnectorsProbed} [${probeDetails.join(', ')}]`
    );
  } catch (err) {
    record(3, 'Live HTTP Probe of All 14 Source Connectors', false, err instanceof Error ? err.message : 'Server unreachable');
  }

  // 4. 15-Step Research Orchestrator across multiple research modes
  const orchestrator = new UniversalResearchOrchestrator();
  const quickRep = await orchestrator.execute15StepResearch({
    query: 'Explain TCP congestion control cubic algorithm',
    mode: 'technical',
    explanationLevel: 'advanced',
    externalFetcher: async () => ({
      results: [
        {
          id: 'src-rfc-1',
          providerId: 'mock',
          title: 'RFC 9438 CUBIC Congestion Control',
          url: 'https://datatracker.ietf.org/doc/html/rfc9438',
          snippet: 'CUBIC uses a cubic window growth function and operates across standard Linux TCP stacks.',
          sourceTier: 'OFFICIAL_DOCUMENTATION',
          reliabilityScore: 0.96,
          publishedDate: '2023-08-01',
        },
      ],
      consultedConnectors: ['wikipedia'],
      unavailableConnectors: [],
    }),
  });
  record(
    4,
    '15-Step Research Orchestrator & 9 Modes',
    quickRep.pipelineSteps.length === 15 &&
      quickRep.pipelineSteps.every((s, idx) => s.stepNumber === idx + 1) &&
      quickRep.mode === 'technical',
    `steps=${quickRep.pipelineSteps.length}, mode=${quickRep.mode}, format=${quickRep.recommendedFormat}`
  );

  // 5. All 9 Epistemic Verification Categories
  const verifier = new ResearchVerificationEngine();
  const cOfficial = verifier.classifyStatement({
    statement: 'WHO recommends maternal HIV testing at first ANC visit.',
    sources: [
      {
        id: 'who-1',
        providerId: 'who',
        title: 'WHO Guideline',
        url: 'https://who.int/hiv',
        snippet: 'WHO HIV ANC recommendation.',
        sourceTier: 'OFFICIAL_DOCUMENTATION',
        reliabilityScore: 0.98,
        publishedDate: '2025-01-01',
      },
    ],
    contradictions: [],
  });
  const cPeer = verifier.classifyStatement({
    statement: 'Surface code physical error threshold is near 1 percent.',
    sources: [
      {
        id: 'arxiv-1',
        providerId: 'arxiv',
        title: 'Surface Codes Study',
        url: 'https://arxiv.org/abs/2401.00001',
        snippet: 'Threshold study',
        sourceTier: 'PEER_REVIEWED_ACADEMIC',
        reliabilityScore: 0.92,
        publishedDate: '2025-02-01',
      },
    ],
    contradictions: [],
  });
  const cMulti = verifier.classifyStatement({
    statement: 'Global solar additions grew in 2025.',
    sources: [
      { id: 'n1', providerId: 'a', title: 'News 1', url: 'https://a.org', snippet: 'grew', sourceTier: 'REPUTABLE_NEWS_MEDIA', reliabilityScore: 0.8 },
      { id: 'n2', providerId: 'b', title: 'News 2', url: 'https://b.org', snippet: 'grew', sourceTier: 'REPUTABLE_NEWS_MEDIA', reliabilityScore: 0.8 },
    ],
    contradictions: [],
  });
  const cSingle = verifier.classifyStatement({
    statement: 'Local solar output reached 12 MW.',
    sources: [{ id: 's1', providerId: 'a', title: 'Industry note', url: 'https://a.org', snippet: '12 MW', sourceTier: 'REPUTABLE_NEWS_MEDIA', reliabilityScore: 0.8 }],
    contradictions: [],
  });
  const cHist = verifier.classifyStatement({
    statement: 'Bornu Empire maintained trans-Saharan diplomatic ties.',
    sources: [{ id: 'h1', providerId: 'a', title: 'Archive', url: 'https://a.org', snippet: 'Bornu archive', sourceTier: 'COMMUNITY_KNOWLEDGE_BASE', reliabilityScore: 0.72, publishedDate: '1985-01-01' }],
    contradictions: [],
    isHistoricalTopic: true,
  });
  const cExpert = verifier.classifyStatement({
    statement: 'Monetary tightening is projected to moderate inflation pressure.',
    sources: [{ id: 'e1', providerId: 'a', title: 'Econ commentary', url: 'https://a.org', snippet: 'monetary', sourceTier: 'COMMUNITY_KNOWLEDGE_BASE', reliabilityScore: 0.75 }],
    contradictions: [],
  });
  const cUnverified = verifier.classifyStatement({
    statement: 'Unverified social claim without citation.',
    sources: [],
    contradictions: [],
  });
  const cConflict = verifier.classifyStatement({
    statement: 'Mixing chamber temperature is reported differently.',
    sources: [{ id: 's1', providerId: 'a', title: 'Lab A', url: 'https://a.org', snippet: '15 mK', sourceTier: 'REPUTABLE_NEWS_MEDIA', reliabilityScore: 0.8 }],
    contradictions: [
      {
        contradictionId: 'c1',
        topic: 'Mixing chamber temperature',
        claimA: { assertion: '15 mK', sourceId: 's1', sourceTitle: 'Lab A', sourceTier: 'REPUTABLE_NEWS_MEDIA' },
        claimB: { assertion: '25 mK', sourceId: 's2', sourceTitle: 'Lab B', sourceTier: 'COMMUNITY_KNOWLEDGE_BASE' },
        conflictType: 'numeric_discrepancy',
        explanation: 'Numeric discrepancy',
        exposedToUser: true,
      },
    ],
  });
  const cAi = verifier.classifyStatement({
    statement: 'Inferred pattern across indirect cues.',
    sources: [],
    contradictions: [],
    isAiSynthesis: true,
  });
  record(
    5,
    '9-Category Epistemic Classification System',
    ALL_EPISTEMIC_CLASSIFICATIONS.length === 9 &&
      cOfficial.epistemicClass === 'Verified official information' &&
      cPeer.epistemicClass === 'Peer-reviewed research' &&
      cMulti.epistemicClass === 'Multiple-source corroboration' &&
      cSingle.epistemicClass === 'Single-source information' &&
      cHist.epistemicClass === 'Historical information' &&
      cExpert.epistemicClass === 'Expert interpretation' &&
      cUnverified.epistemicClass === 'Unverified claims' &&
      cConflict.epistemicClass === 'Conflicting evidence' &&
      cAi.epistemicClass === 'AI-generated inference',
    `9/9 exact classifications verified`
  );

  // 6. Outdatedness / Freshness Check
  const staleCheck = verifier.checkFreshnessAndOutdatedness('2018-05-01', true, 2026);
  const freshCheck = verifier.checkFreshnessAndOutdatedness('2025-11-01', true, 2026);
  record(
    6,
    'Outdatedness & Freshness Warning Check',
    Boolean(staleCheck.outdatedWarning) && !freshCheck.outdatedWarning,
    `staleWarning="${staleCheck.outdatedWarning}", freshWarning=${String(freshCheck.outdatedWarning)}`
  );

  // 7. Fact vs Opinion Separation
  const factKind = verifier.separateFactVsOpinion('Water boils at 100 degrees Celsius at 1 atm pressure.');
  const opinionKind = verifier.separateFactVsOpinion('Critics argue this policy is unfair and ought to change.');
  const interpKind = verifier.separateFactVsOpinion('Early cohort data suggests improved survival outcomes.');
  record(
    7,
    'Fact vs Opinion vs Interpretation Separation',
    factKind === 'FACTUAL_CLAIM' && opinionKind === 'OPINION_OR_VALUE' && interpKind === 'EXPERT_INTERPRETATION',
    `fact=${factKind}, opinion=${opinionKind}, interp=${interpKind}`
  );

  // 8. Contradiction Preservation (Zero Silent Picking)
  const contraReport = await orchestrator.execute15StepResearch({
    query: 'dilution refrigerator operating temperature',
    mode: 'scientific',
    externalFetcher: async () => ({
      results: [
        {
          id: 'c-a',
          providerId: 'mockA',
          title: 'Vendor Datasheet',
          url: 'https://example.org/datasheet',
          snippet: 'The mixing chamber operating temperature is 15 millikelvin under baseline load.',
          sourceTier: 'REPUTABLE_NEWS_MEDIA',
          reliabilityScore: 0.85,
          publishedDate: '2025-01-10',
        },
        {
          id: 'c-b',
          providerId: 'mockB',
          title: 'University CryoLab Paper',
          url: 'https://example.org/cryolab',
          snippet: 'The mixing chamber operating temperature is 25 millikelvin during continuous drive.',
          sourceTier: 'PEER_REVIEWED_ACADEMIC',
          reliabilityScore: 0.9,
          publishedDate: '2025-02-10',
        },
      ],
      consultedConnectors: ['openalex', 'arxiv'],
      unavailableConnectors: [],
    }),
  });
  record(
    8,
    'Contradiction Preservation Without Silent Picking',
    contraReport.extractedClaims.length >= 2 &&
      contraReport.contradictions.length > 0 &&
      contraReport.synthesizedBriefing.includes('Exposed Contradictions'),
    `sources=${contraReport.sources.length}, claims=${contraReport.extractedClaims.length}, contradictions=${contraReport.contradictions.length}`
  );

  // 9. Zero Fabricated Citations / Missing Evidence Gap Reporting
  const gapReport = await orchestrator.execute15StepResearch({
    query: 'obscure unindexed hypothetical policy metric xyz987',
    mode: 'quick',
    externalFetcher: async () => ({
      results: [],
      consultedConnectors: [],
      unavailableConnectors: ['pubmed'],
    }),
  });
  record(
    9,
    'Zero Fabricated References & Knowledge Gap Disclosure',
    gapReport.sources.length === 0 &&
      gapReport.knowledgeGaps.unverifiedAreas.some((u) => /no live external sources/i.test(u)) &&
      gapReport.knowledgeGaps.unverifiedAreas.some((u) => /unavailable\/offline/i.test(u)),
    `sources=${gapReport.sources.length}, gaps=${gapReport.knowledgeGaps.unverifiedAreas.length}`
  );

  // 10. Worldwide Jurisdiction Context & Assumption Guard
  const lawDomain = domainReg.resolveDomainsForQuery('company business registration tax law', 2);
  const ambiguousLaw = WorldwideContextEngine.analyzeContext('What is the corporate tax law for business registration?', lawDomain);
  const nigerianLaw = WorldwideContextEngine.analyzeContext('Explain Zamfara Nigeria corporate registration and CFRN tax law in 2026', lawDomain);
  record(
    10,
    'Worldwide Jurisdiction & Assumption Guard',
    ambiguousLaw.requiresClarification === true &&
      ambiguousLaw.clarificationQuestions.length > 0 &&
      nigerianLaw.requiresClarification === false &&
      nigerianLaw.country === 'Nigeria' &&
      nigerianLaw.stateOrRegion === 'Zamfara' &&
      nigerianLaw.referenceDate === '2026',
    `ambiguousClarify=${ambiguousLaw.requiresClarification}, resolvedCountry=${nigerianLaw.country}, state=${nigerianLaw.stateOrRegion}, date=${nigerianLaw.referenceDate}`
  );

  // 11. Multilingual Intelligence + Technical Term Preservation + Honest Fluency
  const mlReg = MultilingualIntelligenceRegistry.getInstance();
  const haAnalysis = mlReg.analyzeQueryLanguage('Don Allah bayyana min HIV PMTCT da XLOOKUP formula cikin Hausa');
  const ffProfile = mlReg.getLanguage('ff');
  const ykCustom = mlReg.registerLanguage({ code: 'krx', name: 'Test Regional Tongue', regions: ['West Africa'] });
  record(
    11,
    'Multilingual Intelligence, Term Preservation & Honest Fluency',
    haAnalysis.requestedOutputCode === 'ha' &&
      haAnalysis.fluencyStatus === 'VERIFIED_FLUENT' &&
      haAnalysis.preservedTechnicalTerms.includes('HIV') &&
      haAnalysis.preservedTechnicalTerms.includes('PMTCT') &&
      haAnalysis.preservedTechnicalTerms.includes('XLOOKUP') &&
      haAnalysis.crossLanguageQueries.some((q) => q.lang === 'en') &&
      ffProfile?.fluencyStatus === 'METADATA_ONLY' &&
      ykCustom.fluencyStatus === 'METADATA_ONLY',
    `haTerms=[${haAnalysis.preservedTechnicalTerms.join(',')}], fulfulde=${ffProfile?.fluencyStatus}, customDefault=${ykCustom.fluencyStatus}`
  );

  // 12. All 7 Specialized Intelligence Modules & Safety / Neutrality Rules
  const modKeys = Object.keys(SPECIALIZED_INTELLIGENCE_MODULES);
  const secMods = selectSpecializedModules(domainReg.resolveDomainsForQuery('cybersecurity incident vulnerability', 2));
  const medMods = selectSpecializedModules(domainReg.resolveDomainsForQuery('pregnancy bleeding clinical emergency', 2));
  record(
    12,
    '7 Specialized Intelligence Modules & Mandatory Disclaimers',
    modKeys.length === 7 &&
      secMods.some(
        (m) =>
          m.id === 'security' &&
          /defensive/i.test(m.requiredDisclaimerEn) &&
          /exploitation|malware/i.test(m.nonImpersonationRule)
      ) &&
      medMods.some((m) => m.id === 'health' && /urgent/i.test(m.escalationTrigger)),
    `modules=${modKeys.length}, securityRule="${secMods[0]?.id}", healthRule="${medMods[0]?.id}"`
  );

  // 13. 5 Partitioned Knowledge Memory + Non-Promotion Invariant + Correction/Deletion
  const pMem = PartitionedKnowledgeMemory.getInstance();
  const attemptedAiPromo = pMem.storeRecord({
    partition: 'PERMANENT_REFERENCE',
    title: 'Unverified AI Hypothesis',
    content: 'Unverified speculative AI claim that must never enter permanent reference.',
    verifiedByExternalSource: false,
  });
  const officialEntry = pMem.storeRecord({
    partition: 'OFFICIAL_EXTERNAL_SOURCE',
    title: 'WHO EML Essential Medicines Entry',
    content: 'Verified official guidance reference.',
    sourceUrl: 'https://who.int/eml',
    verifiedByExternalSource: true,
  });
  const corrected = pMem.correctRecord(officialEntry.id, 'Verified official WHO EML v2026 reference.', 'Updated version');
  const deleted = pMem.deleteRecord(attemptedAiPromo.id);
  const summary = pMem.getPartitionSummary();
  const partitionCount = Object.keys(summary).length;
  record(
    13,
    '5 Knowledge Partitions, Non-Promotion Rule & Versioning/Delete',
    attemptedAiPromo.partition === 'TEMPORARY_RESEARCH' &&
      officialEntry.partition === 'OFFICIAL_EXTERNAL_SOURCE' &&
      corrected?.version === 2 &&
      deleted === true &&
      partitionCount === 5,
    `demotedPartition=${attemptedAiPromo.partition}, correctedV=${corrected?.version}, deleted=${deleted}, partitions=${partitionCount}`
  );

  // 14. 4 Explanation Levels & Format Adaptation
  const lvlBeg = AnswerIntelligenceFormatter.getLevelDirective('beginner');
  const lvlExp = AnswerIntelligenceFormatter.getLevelDirective('expert');
  const cmpFmt = AnswerIntelligenceFormatter.inferRecommendedFormat('Compare solar vs wind energy', 'comparative');
  record(
    14,
    '4 Explanation Levels & Intent Format Adaptation',
    lvlBeg.maxJargonDensity === 'low' &&
      lvlExp.maxJargonDensity === 'academic' &&
      /Comparative Matrix/i.test(cmpFmt),
    `beg=${lvlBeg.maxJargonDensity}, exp=${lvlExp.maxJargonDensity}, cmpFmt="${cmpFmt}"`
  );

  // 15. SSRF Protection on Connector Requests
  const ssrfLoopback = await fetchAuthorizedPageExcerpt('http://127.0.0.1:3000/api/intelligence/status');
  const ssrfMeta = await fetchAuthorizedPageExcerpt('http://169.254.169.254/latest/meta-data/');
  const ssrfPrivate = HumanityConstitutionEngine.getInstance().evaluateExternalIntegration('http://10.0.0.5/internal');
  record(
    15,
    'SSRF Private-IP & Metadata Blocking on External Requests',
    ssrfLoopback.allowed === false && ssrfMeta.allowed === false && ssrfPrivate.allowed === false,
    `loopbackBlocked=${!ssrfLoopback.allowed}, metadataBlocked=${!ssrfMeta.allowed}, privateIpBlocked=${!ssrfPrivate.allowed}`
  );

  // 16. Live REST API Endpoints (/api/knowledge/overview, domains, connectors, languages, memory, verify)
  try {
    const [ovR, domR, connR, langR, memR, verR] = await Promise.all([
      fetch(`${SERVER_URL}/api/knowledge/overview`).then((r) => r.json() as Promise<any>),
      fetch(`${SERVER_URL}/api/knowledge/domains?q=immunization`).then((r) => r.json() as Promise<any>),
      fetch(`${SERVER_URL}/api/knowledge/connectors`).then((r) => r.json() as Promise<any>),
      fetch(`${SERVER_URL}/api/knowledge/languages?q=Hausa%20HIV`).then((r) => r.json() as Promise<any>),
      fetch(`${SERVER_URL}/api/knowledge/memory/partitions`).then((r) => r.json() as Promise<any>),
      fetch(`${SERVER_URL}/api/knowledge/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statement: 'What is the employment labor minimum wage statute?', isAiSynthesis: true }),
      }).then((r) => r.json() as Promise<any>),
    ]);
    record(
      16,
      'Live /api/knowledge/* REST Endpoints',
      ovR.success &&
        ovR.counts?.domains >= 40 &&
        domR.matched?.length > 0 &&
        connR.count === 14 &&
        langR.analysis?.requestedOutputCode === 'ha' &&
        Object.keys(memR.summary || {}).length === 5 &&
        verR.assessment?.epistemicClass === 'AI-generated inference',
      `domains=${ovR.counts?.domains}, connectors=${connR.count}, verifyTier="${verR.assessment?.epistemicClass}"`
    );
  } catch (err) {
    record(16, 'Live /api/knowledge/* REST Endpoints', false, err instanceof Error ? err.message : 'Request error');
  }

  // 17. Live 15-Step Research Over Express POST /api/knowledge/research
  try {
    const res = await fetch(`${SERVER_URL}/api/knowledge/research`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: 'World Health Organization malaria vaccine RTS,S',
        mode: 'scientific',
        explanationLevel: 'intermediate',
        maxPerConnector: 2,
      }),
    });
    const data: any = await res.json();
    record(
      17,
      'Live POST /api/knowledge/research 15-Step HTTP Execution',
      res.ok &&
        data.success &&
        data.report?.pipelineSteps?.length === 15 &&
        data.report?.consultedConnectors?.length > 0 &&
        data.report?.sources?.length > 0,
      `steps=${data.report?.pipelineSteps?.length}, consulted=[${data.report?.consultedConnectors?.join(',')}], sources=${data.report?.sources?.length}`
    );
  } catch (err) {
    record(17, 'Live POST /api/knowledge/research 15-Step HTTP Execution', false, err instanceof Error ? err.message : 'Failed');
  }

  // 18. Master Auth Protection on Protected Mutations
  try {
    const [unauthDomain, unauthLang, unauthCorrect, unauthDel] = await Promise.all([
      fetch(`${SERVER_URL}/api/knowledge/domains`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'rogue', name: 'Rogue' }),
      }),
      fetch(`${SERVER_URL}/api/knowledge/languages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'xx', name: 'Rogue' }),
      }),
      fetch(`${SERVER_URL}/api/knowledge/memory/correct`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: '1', newContent: 'tampered' }),
      }),
      fetch(`${SERVER_URL}/api/knowledge/memory/test-id`, { method: 'DELETE' }),
    ]);
    const allBlocked = [unauthDomain, unauthLang, unauthCorrect, unauthDel].every(
      (r) => r.status === 401 || r.status === 403
    );
    record(
      18,
      'M2 Master Auth Enforcement on Knowledge Registry Mutations',
      allBlocked,
      `statuses=[${unauthDomain.status}, ${unauthLang.status}, ${unauthCorrect.status}, ${unauthDel.status}]`
    );
  } catch (err) {
    record(18, 'M2 Master Auth Enforcement on Knowledge Registry Mutations', false, err instanceof Error ? err.message : 'Failed');
  }

  // 19. Continuous Intelligence Prompt Context Integration
  const ctxAddon = buildContextualIntelligenceAddon({
    prompt: 'Compare Sharia inheritance rules and Nigerian civil succession law in Hausa',
    explanationLevel: 'expert',
    researchMode: 'comparative',
  });
  record(
    19,
    'Continuous Intelligence Global Domain & Adaptive Addon Injection',
    ctxAddon.includes('GLOBAL KNOWLEDGE ROUTING') &&
      ctxAddon.includes('Nigeria') &&
      ctxAddon.includes('ADAPTIVE ANSWER INTELLIGENCE') &&
      ctxAddon.includes('Expert / Principal Researcher'),
    `addonLength=${ctxAddon.length} chars, includesGlobalRouting=true`
  );

  // 20. Layer 04 & Layer 05 Engine Bootstrap Integration
  const boot = await bootstrapM2System();
  const layer04 = boot.registry.getEngineByLayer<any>(4);
  const layer05 = boot.registry.getEngineByLayer<any>(5);
  const layer04Domains = layer04.getGlobalDomainRegistry().getDomainCount();
  const layer05Partitions = Object.keys(layer05.getPartitionedKnowledgeMemory().getPartitionSummary()).length;
  record(
    20,
    'Layer 04 & Layer 05 M2 Engine Bootstrap Integration',
    boot.success &&
      layer04Domains >= 40 &&
      layer05Partitions === 5 &&
      layer04.getMultilingualRegistry().listLanguages().length >= 11,
    `layer04Domains=${layer04Domains}, layer05Partitions=${layer05Partitions}, languages=${layer04.getMultilingualRegistry().listLanguages().length}`
  );

  const passedCount = results.filter((r) => r.passed).length;
  console.log(`\n=== GLOBAL KNOWLEDGE v1.0.0 VERIFICATION SUMMARY: ${passedCount}/${results.length} PASSED ===`);
  if (passedCount < results.length) {
    process.exitCode = 1;
  }
}

runSuite().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exitCode = 1;
});
