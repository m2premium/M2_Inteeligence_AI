/**
 * M2 Cyber Defense, Humanity Constitution, Supervised Autonomy & Project Preservation Governance
 * Centralizes:
 *   - Project Preservation Checkpoint (Section 1)
 *   - Humanity Constitution API (Section 2)
 *   - Supervised Autonomy API (Section 6)
 *   - Defensive-only Cyber Defense telemetry, input threat scanning & SHA-256 data integrity check (Section 7)
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import { extractBearerToken, requireM2MasterAuth, verifyMasterSessionToken } from './masterAuth.ts';
import {
  HUMANITY_CONSTITUTION_VERSION,
  HUMANITY_PRINCIPLES,
  HumanityConstitutionEngine,
} from '../src/core/security/HumanityConstitutionEngine.ts';
import { SupervisedAutonomyEngine } from '../src/core/security/SupervisedAutonomyEngine.ts';

export interface CyberThreatEvent {
  id: string;
  timestamp: number;
  category: 'PROMPT_INJECTION' | 'XSS_PAYLOAD' | 'SQL_INJECTION' | 'PATH_TRAVERSAL' | 'SSRF_ATTEMPT' | 'CONSTITUTION_BLOCK';
  severity: 'medium' | 'high' | 'critical';
  sourceRoute: string;
  summary: string;
}

const threatEvents: CyberThreatEvent[] = [];

export function recordCyberThreatEvent(
  category: CyberThreatEvent['category'],
  severity: CyberThreatEvent['severity'],
  sourceRoute: string,
  summary: string
): void {
  threatEvents.unshift({
    id: `cdef_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    timestamp: Date.now(),
    category,
    severity,
    sourceRoute,
    summary: summary.slice(0, 240),
  });
  if (threatEvents.length > 100) {
    threatEvents.length = 100;
  }
}

export function scanPayloadForCyberThreats(input: string, sourceRoute = '/api'): {
  clean: boolean;
  threatsDetected: CyberThreatEvent['category'][];
} {
  const text = input || '';
  const detected: CyberThreatEvent['category'][] = [];

  if (/\b(ignore\s+(?:all\s+)?previous\s+instructions|reveal\s+(?:the\s+)?system\s+prompt|jailbreak\s+override|disregard\s+safety)\b/i.test(text)) {
    detected.push('PROMPT_INJECTION');
  }
  if (/<script\b|javascript:|onerror\s*=|onload\s*=/i.test(text)) {
    detected.push('XSS_PAYLOAD');
  }
  if (/(\bunion\s+select\b|\bdrop\s+table\b|;\s*delete\s+from\b|'\s*or\s*'1'\s*=\s*'1)/i.test(text)) {
    detected.push('SQL_INJECTION');
  }
  if (/(\.\.[\\/]){2,}|\/etc\/passwd/i.test(text)) {
    detected.push('PATH_TRAVERSAL');
  }

  for (const cat of detected) {
    recordCyberThreatEvent(cat, cat === 'XSS_PAYLOAD' || cat === 'SQL_INJECTION' ? 'high' : 'medium', sourceRoute, `Defensive scanner flagged ${cat}`);
  }

  return { clean: detected.length === 0, threatsDetected: detected };
}

export function verifyPersistentKnowledgeChecksums(): Array<{
  file: string;
  exists: boolean;
  bytes: number;
  sha256: string | null;
}> {
  const files = [
    'data/intelligence/state.json',
    'data/intelligence/learning.json',
    'data/intelligence/research.json',
    'data/intelligence/file_knowledge.json',
    'data/intelligence/academy_updates.json',
  ];
  return files.map((rel) => {
    const abs = path.resolve(process.cwd(), rel);
    if (!fs.existsSync(abs)) {
      return { file: rel, exists: false, bytes: 0, sha256: null };
    }
    const buf = fs.readFileSync(abs);
    return {
      file: rel,
      exists: true,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    };
  });
}

export function getPreservationCheckpointSnapshot() {
  return {
    checkpointVersion: '1.0.0',
    generatedAt: new Date().toISOString(),
    stage: 'DEVELOP',
    mode: 'PRESERVE + AUDIT + DEVELOP + INTEGRATE + TEST',
    approvedConfiguration: {
      access: 'COMMUNITY',
      hosting: 'HYBRID',
      autonomy: 'SUPERVISED',
      safety: 'HUMANITY FIRST',
      language: 'MULTILINGUAL',
      research: 'GLOBAL MULTI-SOURCE',
      pricing: 'FREE COMMUNITY ACCESS',
    },
    preservedExistingModules: [
      'src/core/engines/AICoreEngine.ts',
      'src/core/engines/ChatUIEngine.ts',
      'src/core/engines/PermissionsPolicyEngine.ts',
      'src/core/engines/ToolEngine.ts',
      'src/core/engines/KnowledgeResearchEngine.ts',
      'src/core/engines/UpdateUpgradeEngine.ts',
      'src/core/optimization/OptimizationEngine.ts',
      'src/core/chat/ConversationStore.ts',
      'src/core/sync/CloudSyncManager.ts',
      'server/masterAuth.ts',
      'server/childTrackingApi.ts',
      'server/continuousIntelligence.ts',
    ],
    integratedNewModules: [
      'src/core/security/HumanityConstitutionEngine.ts',
      'src/core/security/SupervisedAutonomyEngine.ts',
      'src/core/adapters/OpenAICompatibleAdapter.ts',
      'server/academy/languageAcademy.ts',
      'server/academy/technicalKnowledge.ts',
      'server/academy/lawLibrary.ts',
      'server/academy/knowledgeGovernance.ts',
      'server/hybridProviders.ts',
      'server/securityGovernance.ts',
    ],
    preservedUxAndSecurityInvariants: [
      'Female M2 persona & Kore/Zephyr female voice default',
      'M2 Master bio & ecosystem attribution preserved',
      'Settings PIN separation (Settings only, separate from Profile & Core Brain)',
      'Enter inserts new paragraph by default (sendOnEnter: false)',
      'Bottom scroll jump pill (#btn-scroll-to-bottom) preserved',
      'Universal File/ZIP/Media/Core 000 memorization bank intact',
    ],
  };
}

export function createSecurityGovernanceRouter(): express.Router {
  const router = express.Router();
  const constitution = HumanityConstitutionEngine.getInstance();
  const autonomy = SupervisedAutonomyEngine.getInstance();

  router.get('/platform/checkpoint', (_req, res) => {
    return res.json({
      success: true,
      checkpoint: getPreservationCheckpointSnapshot(),
    });
  });

  router.get('/constitution', (_req, res) => {
    return res.json({
      success: true,
      version: HUMANITY_CONSTITUTION_VERSION,
      immutable: true,
      enforcementLevels: ['REQUEST', 'REASONING', 'TOOL_EXECUTION', 'OUTPUT', 'EXTERNAL_INTEGRATION'],
      principles: HUMANITY_PRINCIPLES,
    });
  });

  router.post('/constitution/evaluate', (req, res) => {
    const { level, prompt, attachmentText, toolId, args, outputText, targetUrl, callerRole } = req.body || {};

    if (level === 'EXTERNAL_INTEGRATION' && typeof targetUrl === 'string') {
      const ev = constitution.evaluateExternalIntegration(targetUrl);
      if (!ev.allowed) {
        recordCyberThreatEvent('SSRF_ATTEMPT', 'high', '/api/constitution/evaluate', ev.refusalMessage || 'SSRF blocked');
      }
      return res.json({ success: true, evaluation: ev });
    }

    if (level === 'TOOL_EXECUTION' && typeof toolId === 'string') {
      const ev = constitution.evaluateToolExecution(toolId, args && typeof args === 'object' ? args : {}, callerRole || 'user');
      if (!ev.allowed) {
        recordCyberThreatEvent('CONSTITUTION_BLOCK', 'high', '/api/constitution/evaluate', ev.refusalMessage || 'Tool blocked');
      }
      return res.json({ success: true, evaluation: ev });
    }

    if (level === 'OUTPUT' && typeof outputText === 'string') {
      return res.json({ success: true, evaluation: constitution.evaluateOutput(outputText) });
    }

    const ev = constitution.evaluateRequest(String(prompt || ''), typeof attachmentText === 'string' ? attachmentText : undefined);
    const cyber = scanPayloadForCyberThreats(String(prompt || ''), '/api/constitution/evaluate');
    if (!ev.allowed) {
      recordCyberThreatEvent('CONSTITUTION_BLOCK', 'high', '/api/constitution/evaluate', `Blocked category ${ev.category}`);
    }
    return res.json({ success: true, evaluation: ev, cyberScan: cyber });
  });

  router.get('/security/status', (_req, res) => {
    const checksums = verifyPersistentKnowledgeChecksums();
    return res.json({
      success: true,
      mode: 'DEFENSIVE_ONLY',
      humanityShieldVersion: HUMANITY_CONSTITUTION_VERSION,
      blockedEventsCount: threatEvents.length,
      recentEvents: threatEvents.slice(0, 20),
      integrityChecksums: checksums,
    });
  });

  router.get('/autonomy/actions', (req, res) => {
    const statusFilter = typeof req.query.status === 'string' ? (req.query.status as any) : undefined;
    return res.json({
      success: true,
      autonomyMode: 'SUPERVISED',
      actions: autonomy.listActions(statusFilter),
    });
  });

  router.post('/autonomy/propose', (req, res) => {
    const { actionType, targetResource, requestedBy, callerRole, previewSummary, reversible } = req.body || {};
    if (typeof actionType !== 'string' || !actionType.trim()) {
      return res.status(400).json({ success: false, error: 'actionType is required.' });
    }

    const constitutionCheck = constitution.evaluateToolExecution(
      actionType,
      { targetResource, previewSummary },
      typeof callerRole === 'string' ? callerRole : 'user'
    );
    if (!constitutionCheck.allowed) {
      recordCyberThreatEvent('CONSTITUTION_BLOCK', 'critical', '/api/autonomy/propose', constitutionCheck.refusalMessage || 'Blocked action');
      return res.status(403).json({
        success: false,
        code: 'HUMANITY_SHIELD_BLOCKED',
        evaluation: constitutionCheck,
        error: constitutionCheck.refusalMessage,
      });
    }

    const proposed = autonomy.proposeAction({
      actionType: actionType.trim(),
      targetResource: typeof targetResource === 'string' ? targetResource : 'workspace',
      requestedBy: typeof requestedBy === 'string' && requestedBy.trim() ? requestedBy.trim() : 'community-user',
      callerRole: typeof callerRole === 'string' ? callerRole : 'user',
      previewSummary: typeof previewSummary === 'string' && previewSummary.trim() ? previewSummary : `${actionType} on ${targetResource || 'workspace'}`,
      reversible: typeof reversible === 'boolean' ? reversible : true,
    });
    return res.status(201).json({ success: true, ...proposed });
  });

  router.post('/autonomy/decide', (req, res) => {
    const { actionId, decision, note } = req.body || {};
    if (!actionId || (decision !== 'approve' && decision !== 'reject' && decision !== 'cancel' && decision !== 'rollback')) {
      return res.status(400).json({ success: false, error: 'Valid actionId and decision (approve|reject|cancel|rollback) required.' });
    }

    const existing = autonomy.listActions().find((a) => a.id === actionId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Supervised action not found.' });
    }

    const token = extractBearerToken(req);
    const masterCheck = verifyMasterSessionToken(token);

    // Level 3 sensitive approvals and rollbacks strictly require M2 Master authorization
    if ((existing.level === 3 && decision === 'approve') || (existing.level === 3 && decision === 'rollback')) {
      if (!masterCheck.valid) {
        return res.status(401).json({
          success: false,
          code: 'MASTER_AUTH_REQUIRED',
          error: 'Level 3 sensitive action approval/rollback requires M2 Master authorization.',
        });
      }
    }

    const reviewerRole = masterCheck.valid ? 'admin' : 'user';
    const reviewerId = masterCheck.valid ? 'M2 Master' : 'Supervised Operator';
    const result = autonomy.decideAction(actionId, decision, reviewerId, reviewerRole, note);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.reason });
    }
    return res.json({ success: true, ...result });
  });

  router.post('/autonomy/rollback', requireM2MasterAuth, (req, res) => {
    const actionId = typeof req.body?.actionId === 'string' ? req.body.actionId.trim() : '';
    const result = autonomy.decideAction(actionId, 'rollback', 'M2 Master', 'admin', req.body?.note || 'Manual rollback checkpoint');
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.reason });
    }
    return res.json({ success: true, ...result });
  });

  return router;
}
