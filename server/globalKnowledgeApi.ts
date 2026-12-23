/**
 * M2 Global Knowledge & Intelligence System — Unified REST API Router (/api/knowledge)
 * Connects the 40-Domain Registry, Unified Live Source Connectors, 15-Step Research Orchestrator,
 * 9-Category Epistemic Verifier, Multilingual Registry, Worldwide Context Engine,
 * and 5-Partitioned Knowledge Memory into Express without duplicating existing engines.
 */

import express from 'express';
import { requireM2MasterAuth } from './masterAuth.ts';
import { GlobalDomainRegistry, type GlobalDomainCategoryGroup } from '../src/core/knowledge/GlobalDomainRegistry.ts';
import { MultilingualIntelligenceRegistry } from '../src/core/knowledge/MultilingualIntelligence.ts';
import {
  PartitionedKnowledgeMemory,
  UniversalResearchOrchestrator,
} from '../src/core/knowledge/UniversalResearchOrchestrator.ts';
import {
  ALL_EPISTEMIC_CLASSIFICATIONS,
  ResearchVerificationEngine,
} from '../src/core/knowledge/ResearchVerificationEngine.ts';
import { SPECIALIZED_INTELLIGENCE_MODULES } from '../src/core/knowledge/SpecializedIntelligenceModules.ts';
import { WorldwideContextEngine } from '../src/core/knowledge/WorldwideContextEngine.ts';
import { UnifiedSourceConnectorRegistry } from './globalKnowledgeConnectors.ts';
import type {
  ExplanationLevel,
  KnowledgePartitionType,
  ResearchMode,
} from '../src/core/contracts/knowledge.ts';

const VALID_MODES = new Set<ResearchMode>([
  'quick',
  'deep',
  'comparative',
  'historical',
  'scientific',
  'legal',
  'investigative',
  'technical',
  'multidisciplinary',
]);

const VALID_LEVELS = new Set<ExplanationLevel>(['beginner', 'intermediate', 'advanced', 'expert']);

export function createGlobalKnowledgeRouter(): express.Router {
  const router = express.Router();
  const domainRegistry = GlobalDomainRegistry.getInstance();
  const connectorRegistry = UnifiedSourceConnectorRegistry.getInstance();
  const multilingualRegistry = MultilingualIntelligenceRegistry.getInstance();
  const orchestrator = new UniversalResearchOrchestrator();
  const partitionMemory = PartitionedKnowledgeMemory.getInstance();
  const verifier = new ResearchVerificationEngine();

  // Overview snapshot
  router.get('/overview', (_req, res) => {
    const connectors = connectorRegistry.listConnectors();
    return res.json({
      success: true,
      systemVersion: '1.0.0-foundation',
      counts: {
        domains: domainRegistry.getDomainCount(),
        connectors: connectors.length,
        operationalConnectors: connectors.filter((c) => c.healthStatus === 'operational').length,
        specializedModules: Object.keys(SPECIALIZED_INTELLIGENCE_MODULES).length,
        languages: multilingualRegistry.listLanguages().length,
        epistemicCategories: ALL_EPISTEMIC_CLASSIFICATIONS.length,
        partitions: partitionMemory.getPartitionSummary(),
      },
      specializedModules: Object.values(SPECIALIZED_INTELLIGENCE_MODULES),
      epistemicCategories: ALL_EPISTEMIC_CLASSIFICATIONS,
    });
  });

  // Domains: list + resolve + dynamic runtime registration
  router.get('/domains', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category =
      typeof req.query.category === 'string' && req.query.category.trim()
        ? (req.query.category.trim() as GlobalDomainCategoryGroup)
        : undefined;

    if (q) {
      const matched = domainRegistry.resolveDomainsForQuery(q, 5);
      return res.json({
        success: true,
        query: q,
        totalDomains: domainRegistry.getDomainCount(),
        matched,
        domains: domainRegistry.listDomains(category),
      });
    }

    return res.json({
      success: true,
      totalDomains: domainRegistry.getDomainCount(),
      domains: domainRegistry.listDomains(category),
    });
  });

  router.post('/domains', requireM2MasterAuth, (req, res) => {
    try {
      const body = req.body || {};
      const domain = domainRegistry.registerDomain({
        id: String(body.id || ''),
        name: String(body.name || ''),
        categoryGroup: body.categoryGroup,
        specializedInstructions: String(body.specializedInstructions || ''),
        approvedSources: Array.isArray(body.approvedSources) ? body.approvedSources : [],
        searchConnectors: Array.isArray(body.searchConnectors) ? body.searchConnectors : ['wikipedia', 'openalex'],
        verificationRules: Array.isArray(body.verificationRules) ? body.verificationRules : [],
        safetyPolicies: Array.isArray(body.safetyPolicies) ? body.safetyPolicies : [],
        answerFormatting: String(body.answerFormatting || 'Summary -> Evidence -> Citations'),
        keywords: Array.isArray(body.keywords) ? body.keywords : undefined,
        jurisdictionSensitive: Boolean(body.jurisdictionSensitive),
        specializedModuleId: body.specializedModuleId,
      });
      return res.status(201).json({
        success: true,
        totalDomains: domainRegistry.getDomainCount(),
        domain,
      });
    } catch (err) {
      return res.status(400).json({
        success: false,
        error: err instanceof Error ? err.message : 'Invalid domain payload.',
      });
    }
  });

  // Connectors: list & live HTTP health probe
  router.get('/connectors', (_req, res) => {
    const connectors = connectorRegistry.listConnectors();
    return res.json({
      success: true,
      count: connectors.length,
      connectors,
    });
  });

  router.post('/connectors/probe', async (req, res) => {
    const connectorId = typeof req.body?.connectorId === 'string' ? req.body.connectorId.trim() : '';
    if (connectorId) {
      const probe = await connectorRegistry.probeConnector(connectorId);
      return res.json({ success: true, probe });
    }
    const probes = await connectorRegistry.probeAllConnectors();
    return res.json({
      success: true,
      checkedCount: probes.length,
      operationalCount: probes.filter((p) => p.operational).length,
      probes,
    });
  });

  // 15-Step Universal Research Engine
  router.post('/research', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query || query.length < 2) {
      return res.status(400).json({ success: false, error: 'A valid research query is required.' });
    }
    const rawMode = String(req.body?.mode || 'deep').trim().toLowerCase() as ResearchMode;
    const rawLevel = String(req.body?.explanationLevel || 'intermediate').trim().toLowerCase() as ExplanationLevel;
    const mode: ResearchMode = VALID_MODES.has(rawMode) ? rawMode : 'deep';
    const explanationLevel: ExplanationLevel = VALID_LEVELS.has(rawLevel) ? rawLevel : 'intermediate';

    const report = await orchestrator.execute15StepResearch({
      query,
      mode,
      explanationLevel,
      maxPerConnector: typeof req.body?.maxPerConnector === 'number' ? req.body.maxPerConnector : 3,
      externalFetcher: async ({ query: q, crossLanguageQueries, connectors, maxPerConnector }) => {
        return connectorRegistry.queryParallel({
          query: q,
          crossLanguageQueries,
          connectorIds: connectors,
          maxPerConnector,
        });
      },
    });

    return res.json({ success: true, report });
  });

  // Epistemic verification & worldwide context analysis
  router.post('/verify', async (req, res) => {
    const statement = typeof req.body?.statement === 'string' ? req.body.statement.trim() : '';
    if (!statement) {
      return res.status(400).json({ success: false, error: 'A statement string is required for verification.' });
    }
    const sources = Array.isArray(req.body?.sources) ? req.body.sources : [];
    const contradictions = Array.isArray(req.body?.contradictions) ? req.body.contradictions : [];
    const domains = domainRegistry.resolveDomainsForQuery(statement, 2);
    const context = WorldwideContextEngine.analyzeContext(statement, domains);
    const assessment = verifier.classifyStatement({
      statement,
      sources,
      contradictions,
      isVolatileDomain: domains.some((d) => ['health', 'legal_sharia', 'political'].includes(d.specializedModuleId)),
      isHistoricalTopic: domains.some((d) => d.id === 'history_archaeology'),
      isAiSynthesis: Boolean(req.body?.isAiSynthesis),
    });
    return res.json({
      success: true,
      assessment,
      worldwideContext: context,
      matchedDomains: domains,
    });
  });

  // Dynamic Multilingual Intelligence Registry
  router.get('/languages', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const analysis = q ? multilingualRegistry.analyzeQueryLanguage(q) : undefined;
    return res.json({
      success: true,
      languages: multilingualRegistry.listLanguages(),
      analysis,
    });
  });

  router.post('/languages', requireM2MasterAuth, (req, res) => {
    try {
      const body = req.body || {};
      const profile = multilingualRegistry.registerLanguage({
        code: String(body.code || ''),
        iso639_3: body.iso639_3,
        name: String(body.name || ''),
        nativeName: body.nativeName,
        family: body.family,
        scripts: Array.isArray(body.scripts) ? body.scripts : undefined,
        regions: Array.isArray(body.regions) ? body.regions : undefined,
        regionalVariations: Array.isArray(body.regionalVariations) ? body.regionalVariations : undefined,
        fluencyStatus: body.fluencyStatus,
        wikipediaSubdomain: body.wikipediaSubdomain,
        honestCapabilityNote: body.honestCapabilityNote,
      });
      return res.status(201).json({ success: true, profile });
    } catch (err) {
      return res.status(400).json({
        success: false,
        error: err instanceof Error ? err.message : 'Invalid language payload.',
      });
    }
  });

  // Partitioned Knowledge Memory (A-E)
  router.get('/memory/partitions', (req, res) => {
    const partition =
      typeof req.query.partition === 'string' && req.query.partition.trim()
        ? (req.query.partition.trim() as KnowledgePartitionType)
        : undefined;
    return res.json({
      success: true,
      summary: partitionMemory.getPartitionSummary(),
      records: partitionMemory.listRecords(partition),
    });
  });

  router.post('/memory/store', (req, res) => {
    const body = req.body || {};
    if (typeof body.title !== 'string' || typeof body.content !== 'string' || !body.title.trim() || !body.content.trim()) {
      return res.status(400).json({ success: false, error: 'Title and content are required.' });
    }
    const partition: KnowledgePartitionType = body.partition || 'USER_CONVERSATION_MEMORY';
    const record = partitionMemory.storeRecord({
      id: typeof body.id === 'string' ? body.id : undefined,
      partition,
      title: body.title,
      content: body.content,
      domainIds: Array.isArray(body.domainIds) ? body.domainIds : undefined,
      sourceUrl: typeof body.sourceUrl === 'string' ? body.sourceUrl : undefined,
      verifiedByExternalSource: Boolean(body.verifiedByExternalSource),
      ttlHours: typeof body.ttlHours === 'number' ? body.ttlHours : undefined,
    });
    return res.status(201).json({ success: true, record });
  });

  router.post('/memory/correct', requireM2MasterAuth, (req, res) => {
    const { id, newContent, note } = req.body || {};
    if (typeof id !== 'string' || typeof newContent !== 'string' || !newContent.trim()) {
      return res.status(400).json({ success: false, error: 'Record id and newContent are required.' });
    }
    const updated = partitionMemory.correctRecord(id.trim(), newContent, String(note || 'Verified correction'));
    if (!updated) {
      return res.status(404).json({ success: false, error: `Record '${id}' not found.` });
    }
    return res.json({ success: true, record: updated });
  });

  router.delete('/memory/:id', requireM2MasterAuth, (req, res) => {
    const deleted = partitionMemory.deleteRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Record not found.' });
    }
    return res.json({ success: true, deletedId: req.params.id });
  });

  return router;
}
