/**
 * M2 Intelligence AI — Intelligent Chat-to-Dev Task Extraction & Intent Routing Engine
 * Implements CMD: CHAT-ROUTER-001:
 * - 13-category Conversation Intent Classification (casual vs planning vs requirements vs decisions vs execution)
 * - Structured 18-field Task Package Extraction (excluding noise, greetings, and unrelated previous tasks)
 * - Strict Provenance Preservation (USER_REQUIREMENT / USER_DECISION / AI_RECOMMENDATION / ACCEPTED_RECOMMENDATION)
 * - Duplicate-avoidance & Automatic 12-Mode Execution Selection
 */

import type { ChatMessage } from '../contracts/layers.js';
import {
  UnifiedStudioEngine,
  type ProvenanceTag,
  type UnifiedStudioProject,
} from './UnifiedStudioEngine.js';
import type { DevIntakeKind } from './DevEnvironmentBus.js';
import { sanitizeCmdInstructionPayload } from '../../utils/cmdSanitizer.js';

export type ConversationIntent =
  | 'CASUAL_CONVERSATION'
  | 'DISCUSSION'
  | 'PLANNING'
  | 'REQUIREMENT'
  | 'DECISION'
  | 'DEVELOPMENT_TASK'
  | 'BUG_FIX'
  | 'FEATURE_REQUEST'
  | 'EXECUTION_REQUEST'
  | 'PAUSE_OR_RESUME'
  | 'PROJECT_SELECTION'
  | 'DEPLOYMENT_REQUEST'
  | 'FINALIZATION_REQUEST';

export type ExecutionMode =
  | 'PROJECT_INITIALIZATION'
  | 'FEATURE_IMPLEMENTATION'
  | 'UI_UX_MODIFICATION'
  | 'BUG_FIX'
  | 'ARCHITECTURE_MODIFICATION'
  | 'DATABASE_SCHEMA_CHANGE'
  | 'SECURITY_HARDENING'
  | 'TESTING_VERIFICATION'
  | 'DEPLOYMENT'
  | 'FINALIZATION'
  | 'VERSION_UPDATE'
  | 'DOCUMENTATION';

export type ProjectResolutionStatus = 'resolved' | 'new_app_required' | 'ambiguous';

export interface ConversationIntentResult {
  intent: ConversationIntent;
  pauseOrResumeAction?: 'pause' | 'resume';
  provenanceToRecord?: ProvenanceTag;
  shouldTransferToDev: boolean;
  shouldOfferTaskCard: boolean;
  shouldExecuteImmediately: boolean;
  requiresConfirmation: boolean;
  matchedProjectId?: string;
  matchedProjectName?: string;
  reason: string;
}

export interface TaskIntelligenceAnalysis {
  affectedProjectId: string | null;
  projectResolution: ProjectResolutionStatus;
  featureAlreadyExists: boolean;
  reusableComponents: string[];
  duplicateRisk: boolean;
  affectedModules: string[];
  requiresDatabaseChange: boolean;
  requiresMigration: boolean;
  requiresCheckpoint: boolean;
  executionMode: ExecutionMode;
  subTasks: ExecutionMode[];
  verificationRequired: string[];
  conflictingRequirements: string[];
  clarificationNeeded: boolean;
  clarificationQuestion?: string;
}

export interface StructuredTaskPackage {
  projectId: string | null;
  projectName: string;
  projectVersion: string;
  projectResolution: ProjectResolutionStatus;
  taskId: string;
  taskTitle: string;
  taskType: ConversationIntent;
  objective: string;
  requirements: string[];
  acceptedDecisions: string[];
  relevantContext: string[];
  existingImplementation: {
    reuseExisting: boolean;
    matchedFiles: string[];
    reusableModules: string[];
    note: string;
  };
  constraints: string[];
  dependencies: string[];
  affectedModules: string[];
  expectedOutcome: string;
  verificationCriteria: string[];
  riskAssessment: {
    level: 'low' | 'medium' | 'high';
    reason: string;
  };
  executionMode: ExecutionMode;
  subTasks: ExecutionMode[];
  payloadKind: DevIntakeKind;
  executableInstruction: string;
  createdAt: number;
}

const NOISE_LINE_RE =
  /^(?:ok(?:ay)?|thanks?|thank\s+you|thx|bye|goodbye|good\s+(?:morning|afternoon|evening|night)|hello|hi|hey|sannu|nagode|na\s+gode|yauwa|toh?|alright|sure|cool|great|fine|noted|roger|see\s+you(?:\s+(?:later|tomorrow))?)[.!?\s]*$/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'into', 'from', 'that', 'this', 'have', 'should',
  'will', 'would', 'could', 'please', 'make', 'create', 'build', 'add', 'want',
  'need', 'about', 'there', 'their', 'what', 'when', 'where', 'which', 'how',
  'also', 'just', 'then', 'than', 'some', 'more', 'very', 'here', 'only', 'into',
]);

function normalizeLine(line: string): string {
  return line
    .replace(/^ok(?:,\s*|\s+)m2\s+my\s+master[:,]?\s*/i, '')
    .replace(/^ok(?:,\s*|\s+)master[:,]?\s*/i, '')
    .replace(/^[-*•]\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .trim();
}

function isCasualNoise(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  if (NOISE_LINE_RE.test(cleaned)) return true;
  if (/^(?:ok(?:ay)?[\s,!.]*)?(?:thank\s+you|thanks|nagode|na\s+gode)[\s,!.]*$/i.test(cleaned)) {
    return true;
  }
  return false;
}

function extractTopicTokens(text: string): Set<string> {
  return new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s_-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const t of a) {
    if (b.has(t)) inter += 1;
  }
  const union = a.size + b.size - inter;
  return union > 0 ? inter / union : 0;
}

export class M2ChatTaskExtractionEngine {
  /**
   * 1. Conversation Intent Classification (A–M)
   */
  public static classifyConversationIntent(
    messageText: string,
    context?: {
      projects?: readonly UnifiedStudioProject[];
      activeProject?: UnifiedStudioProject | null;
      hasStagedTask?: boolean;
    }
  ): ConversationIntentResult {
    const raw = (messageText || '').trim();
    const lower = raw.toLowerCase();
    const projects = context?.projects ?? UnifiedStudioEngine.getProjects();
    const activeProject = context?.activeProject ?? UnifiedStudioEngine.getActiveProject();

    // Detect if user explicitly named an existing project
    const matchedProject = projects.find((p) => {
      const nameLow = p.name.toLowerCase();
      return nameLow.length >= 2 && lower.includes(nameLow);
    });

    // J. PAUSE_OR_RESUME (must be evaluated BEFORE casual or execution)
    const isPause =
      /\b(pause|stop\s+(?:for\s+now|work|here)?|not\s+now|continue\s+(?:tomorrow|later)|pick\s+(?:this\s+)?up\s+(?:later|tomorrow)|save\s+(?:our\s+)?progress|save\s+checkpoint|i\s+will\s+continue\s+(?:tomorrow|later)|sai\s+(?:gobe|anjima)|zan\s+ci\s*gaba\s+(?:gobe|anjima)|tsaya|hutawa)\b/i.test(
        lower
      ) || /^tomorrow[.!]?$/i.test(lower) || /^stop[.!]?$/i.test(lower);

    if (isPause) {
      return {
        intent: 'PAUSE_OR_RESUME',
        pauseOrResumeAction: 'pause',
        shouldTransferToDev: false,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'User paused work or requested progress checkpoint.',
      };
    }

    const isResume =
      /\b(resume(?:\s+(?:development|project|work|from\s+checkpoint))?|continue\s+(?:development|project|where\s+we\s+left\s+off|from\s+checkpoint)|open\s+last\s+checkpoint|load\s+checkpoint|cigaba\s+da\s+aiki|dawo\s+checkpoint)\b/i.test(
        lower
      );

    if (isResume) {
      return {
        intent: 'PAUSE_OR_RESUME',
        pauseOrResumeAction: 'resume',
        shouldTransferToDev: true,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'User requested resuming development from verified checkpoint.',
      };
    }

    // A. CASUAL_CONVERSATION
    if (
      isCasualNoise(raw) ||
      /^(?:how\s+are\s+you|good\s+(?:morning|afternoon|evening)|who\s+are\s+you|what\s+is\s+your\s+name|ina\s+kwana|yaya\s+dai|ya\s+kk|lafiya)[?!.\s]*$/i.test(
        lower
      )
    ) {
      return {
        intent: 'CASUAL_CONVERSATION',
        shouldTransferToDev: false,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        reason: 'Casual conversation or acknowledgement; no CMD or transfer.',
      };
    }

    // K. PROJECT_SELECTION
    const projectSwitchVerb = projects.some((p) => {
      const escaped = p.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b(open|switch(?:\\s+to)?|select|load)\\s+${escaped}\\b`, 'i').test(lower);
    });
    if (
      /\b(select\s+project|switch\s+project|open\s+project|new\s+app\s+mode|existing\s+app\s+mode)\b/i.test(
        lower
      ) ||
      (projectSwitchVerb && raw.split(/\s+/).length <= 8 && !/\b(approved?|accept(?:ed)?|confirm(?:ed)?)\b/i.test(lower))
    ) {
      return {
        intent: 'PROJECT_SELECTION',
        shouldTransferToDev: true,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        matchedProjectId: matchedProject?.id,
        matchedProjectName: matchedProject?.name,
        reason: 'User requested project selection or switching.',
      };
    }

    // L. DEPLOYMENT_REQUEST
    if (
      /\b(deploy\s+(?:app|this|now|to\s+prod)|connect\s+production\s+domain|verify\s+deploy|set\s+production\s+api)\b/i.test(
        lower
      )
    ) {
      return {
        intent: 'DEPLOYMENT_REQUEST',
        shouldTransferToDev: true,
        shouldOfferTaskCard: true,
        shouldExecuteImmediately: false,
        requiresConfirmation: true,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Deployment configuration/verification requested.',
      };
    }

    // M. FINALIZATION_REQUEST
    if (
      /\b(finalize\s+(?:app|release|project)|export\s+(?:backup|installable|update)\s+(?:zip|package)|build\s+update\s+package)\b/i.test(
        lower
      )
    ) {
      return {
        intent: 'FINALIZATION_REQUEST',
        shouldTransferToDev: true,
        shouldOfferTaskCard: true,
        shouldExecuteImmediately: false,
        requiresConfirmation: true,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Finalization / release ZIP package requested.',
      };
    }

    // I. EXECUTION_REQUEST (Explicit authorization to send/run in Development Environment)
    const isExplicitPushOrRun =
      /^(?:execute|run\s+(?:it|now|task)|implement\s+(?:this\s+)?now|apply\s+(?:this|changes)|confirm\s+execute)[.!?\s]*$/i.test(
        lower
      ) ||
      /\b(send\s+(?:this\s+)?to\s+dev(?:elopment)?(?:\s+env(?:ironment)?)?|push\s+(?:this\s+)?to\s+dev(?:\s+env)?|transfer\s+(?:this\s+)?to\s+dev(?:elopment)?|execute\s+(?:this\s+)?in\s+dev|tura\s+(?:shi|wannan)\s+zuwa\s+dev)/i.test(
        lower
      );

    if (isExplicitPushOrRun) {
      return {
        intent: 'EXECUTION_REQUEST',
        shouldTransferToDev: true,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false, // Always require confirmation step in Stage 2
        requiresConfirmation: true,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Explicit user execution / Development transfer command.',
      };
    }

    // E. DECISION (Explicit approval of requirement/recommendation without automatic execution)
    const isExplicitDecision =
      /\b(approved?|i\s+approve|accept(?:ed)?(?:\s+that|\s+recommendation|\s+this)?|let'?s\s+go\s+with|we\s+will\s+use|confirmed?\s+(?:decision|design|stack|use)|na\s+amince|mun\s+aminta)\b/i.test(
        lower
      ) && !/\b(send\s+to\s+dev|execute|run\s+now)\b/i.test(lower);

    if (isExplicitDecision) {
      return {
        intent: 'DECISION',
        provenanceToRecord: 'USER_DECISION',
        shouldTransferToDev: false,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'User approved a decision or recommendation; recorded with USER_DECISION provenance.',
      };
    }

    // B / C. PLANNING vs DISCUSSION (Check exploratory / brainstorming language BEFORE feature/bug)
    const isQuestionOrExplore =
      /^(?:what|why|how|can\s+we|should\s+we|what\s+do\s+you\s+think|let'?s\s+discuss|let'?s\s+brainstorm|let'?s\s+plan|help\s+me\s+(?:plan|design|think|compare|understand)|explain|tell\s+me|compare|pros\s+and\s+cons)\b/i.test(
        lower
      ) ||
      (/\?$/.test(raw) && !/\b(send\s+to\s+dev|execute|implement\s+now)\b/i.test(lower));

    if (
      isQuestionOrExplore &&
      /\b(architecture|plan|roadmap|workflow|strategy|option|approach|idea|propos(?:e|ed)|design|database|structure)\b/i.test(
        lower
      )
    ) {
      return {
        intent: 'PLANNING',
        shouldTransferToDev: false,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Planning / architecture discussion remains in Chat with context preserved.',
      };
    }

    if (isQuestionOrExplore) {
      return {
        intent: 'DISCUSSION',
        shouldTransferToDev: false,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        reason: 'Exploratory discussion/explanation remains in Chat.',
      };
    }

    // B2. DOCUMENT / DOWNLOAD EXPORT IN CHAT (PDF, Excel, Spreadsheet, Downloadable report/table)
    if (
      /\b(download(?:able)?|sauke|sauko|zazzage|nayi\s+download|pdf|excell?|xlsx|spreadsheet)\b/i.test(lower) &&
      !/\b(new\s+app|sabon\s+app|app\s+builder|in\s+the\s+app|feature\s+in\s+app)\b/i.test(lower)
    ) {
      return {
        intent: 'DISCUSSION',
        shouldTransferToDev: false,
        shouldOfferTaskCard: false,
        shouldExecuteImmediately: false,
        requiresConfirmation: false,
        reason: 'Downloadable PDF/Excel preparation request stays in Chat.',
      };
    }

    // D. REQUIREMENT (Specific capability/constraint statement)
    if (
      /\b(the\s+app\s+(?:must|should|needs\s+to)|requirement\s*:|users?\s+(?:must|should)\s+be\s+able\s+to|we\s+require|dolene\s+app\s+ya)\b/i.test(
        lower
      )
    ) {
      return {
        intent: 'REQUIREMENT',
        provenanceToRecord: 'USER_REQUIREMENT',
        shouldTransferToDev: false,
        shouldOfferTaskCard: true,
        shouldExecuteImmediately: false,
        requiresConfirmation: true,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Specific requirement captured with USER_REQUIREMENT provenance.',
      };
    }

    // G. BUG_FIX
    if (
      /\b(fix\s+(?:the\s+|this\s+|a\s+)?(?:bug|error|issue|crash|broken|layout|login|sync)|repair|resolve\s+(?:the\s+)?(?:error|bug|crash)|gyara\s+matsala)\b/i.test(
        lower
      )
    ) {
      return {
        intent: 'BUG_FIX',
        provenanceToRecord: 'USER_REQUIREMENT',
        shouldTransferToDev: false,
        shouldOfferTaskCard: true,
        shouldExecuteImmediately: false,
        requiresConfirmation: true,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Actionable bug fix task identified.',
      };
    }

    // H. FEATURE_REQUEST
    if (
      /\b(?:add|implement|build|create)\s+(?:a\s+|an\s+|the\s+|new\s+)?(?:[a-z0-9_-]+\s+){0,6}(?:feature|screen|page|button|export|chart|filter|dark\s+mode|search|notification|endpoint|form|tab|modal|card|tracker|module|app|dashboard|system|widget|toggle|view|panel|report)\b/i.test(
        lower
      )
    ) {
      return {
        intent: 'FEATURE_REQUEST',
        provenanceToRecord: 'USER_REQUIREMENT',
        shouldTransferToDev: false,
        shouldOfferTaskCard: true,
        shouldExecuteImmediately: false,
        requiresConfirmation: true,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Actionable feature request ready for Task Package preparation.',
      };
    }

    // F. DEVELOPMENT_TASK (Explicit code/CMD/schema/UI engineering task)
    if (
      /\b(m2-cmd|```|refactor|migrate|schema|endpoint|database\s+table|update\s+ui|redesign|upgrade\s+module)\b/i.test(
        lower
      )
    ) {
      return {
        intent: 'DEVELOPMENT_TASK',
        provenanceToRecord: 'USER_REQUIREMENT',
        shouldTransferToDev: false,
        shouldOfferTaskCard: true,
        shouldExecuteImmediately: false,
        requiresConfirmation: true,
        matchedProjectId: matchedProject?.id || activeProject?.id,
        matchedProjectName: matchedProject?.name || activeProject?.name,
        reason: 'Actionable development task identified.',
      };
    }

    // Default safe fallback: DISCUSSION (never treat ambiguous chat as CMD)
    return {
      intent: 'DISCUSSION',
      shouldTransferToDev: false,
      shouldOfferTaskCard: false,
      shouldExecuteImmediately: false,
      requiresConfirmation: false,
      reason: 'General conversational turn remains in Chat.',
    };
  }

  /**
   * 5. Automatic Execution Mode Selection (All 12 modes + multi-mode ordered subtasks)
   */
  public static selectExecutionMode(
    intent: ConversationIntent,
    text: string,
    hasProject: boolean
  ): { primary: ExecutionMode; subTasks: ExecutionMode[] } {
    const lower = (text || '').toLowerCase();
    const modes: ExecutionMode[] = [];

    if (
      intent === 'FINALIZATION_REQUEST' ||
      /\b(finalize|backup\s+package|installable\s+package|export\s+zip)\b/i.test(lower)
    ) {
      modes.push('FINALIZATION');
    }
    if (/\b(update\s+package|version\s+update|changelog|bump\s+version)\b/i.test(lower)) {
      modes.push('VERSION_UPDATE');
    }
    if (
      intent === 'DEPLOYMENT_REQUEST' ||
      /\b(deploy|production\s+domain|real\s+api|https|ssl)\b/i.test(lower)
    ) {
      modes.push('DEPLOYMENT');
    }
    if (!hasProject || /\b(new\s+app|initialize\s+project|from\s+scratch|sabon\s+app)\b/i.test(lower)) {
      modes.push('PROJECT_INITIALIZATION');
    }
    if (intent === 'BUG_FIX' || /\b(fix|bug|error|crash|broken|repair|hotfix)\b/i.test(lower)) {
      modes.push('BUG_FIX');
    }
    if (/\b(sql|database|schema|table|column|migration|postgres|drizzle|firestore)\b/i.test(lower)) {
      modes.push('DATABASE_SCHEMA_CHANGE');
    }
    if (/\b(auth|security|rbac|pin|lock|encrypt|csrf|xss|ssrf|permission)\b/i.test(lower)) {
      modes.push('SECURITY_HARDENING');
    }
    if (/\b(architecture|refactor|layer|module\s+000|engine\s+bridge)\b/i.test(lower)) {
      modes.push('ARCHITECTURE_MODIFICATION');
    }
    if (/\b(ui|ux|design|layout|theme|colour|color|button|nav\s*bar|screen|style|responsive)\b/i.test(lower)) {
      modes.push('UI_UX_MODIFICATION');
    }
    if (/\b(test|verify|audit|unit\s+test|e2e|qa)\b/i.test(lower)) {
      modes.push('TESTING_VERIFICATION');
    }
    if (/\b(docs?|readme|documentation|guide|manual)\b/i.test(lower)) {
      modes.push('DOCUMENTATION');
    }
    if (modes.length === 0 || intent === 'FEATURE_REQUEST') {
      if (!modes.includes('FEATURE_IMPLEMENTATION')) {
        modes.unshift('FEATURE_IMPLEMENTATION');
      }
    }

    const unique = Array.from(new Set(modes));
    return {
      primary: unique[0] || 'FEATURE_IMPLEMENTATION',
      subTasks: unique,
    };
  }

  /**
   * 4. Private Task Intelligence Analysis
   */
  public static analyzeTask(params: {
    intent: ConversationIntent;
    objectiveText: string;
    projects: readonly UnifiedStudioProject[];
    activeProject: UnifiedStudioProject | null;
    explicitProjectNameHint?: string;
  }): TaskIntelligenceAnalysis {
    const { intent, objectiveText, projects, activeProject, explicitProjectNameHint } = params;
    const lower = objectiveText.toLowerCase();

    // Resolve target project without mixing project contexts
    let targetProject: UnifiedStudioProject | null = null;
    let projectResolution: ProjectResolutionStatus = 'ambiguous';

    const mentionsStandaloneNewApp =
      /\b(?:start|create|build|initialize|make)\s+(?:a\s+|an\s+|brand[\s-]+new\s+)?new\s+(?:standalone\s+)?(?:app|project|application)\b|\b(?:from\s+scratch|sabon\s+app)\b/i.test(
        lower
      ) ||
      (!activeProject && /\b(new\s+app|new\s+project|create\s+app)\b/i.test(lower)) ||
      /\bnew\s+(?:app|project)\b(?!\s+(?:card|screen|page|tab|view|icon|bar|menu|mode|header|footer|route|setting|module|section|drawer|modal|panel|layout|button|widget|theme|skin|version|update))\b/i.test(
        lower
      );
    const namedMatches = projects.filter((p) => {
      const pName = p.name.toLowerCase();
      return (
        (pName.length >= 2 && lower.includes(pName)) ||
        (explicitProjectNameHint && explicitProjectNameHint.toLowerCase().includes(pName))
      );
    });

    if (mentionsStandaloneNewApp && namedMatches.length === 0) {
      targetProject = null;
      projectResolution = 'new_app_required';
    } else if (namedMatches.length === 1) {
      targetProject = namedMatches[0];
      projectResolution = 'resolved';
    } else if (activeProject && (namedMatches.length === 0 || namedMatches.some((p) => p.id === activeProject.id))) {
      targetProject = activeProject;
      projectResolution = 'resolved';
    } else if (namedMatches.length > 1) {
      targetProject = null;
      projectResolution = 'ambiguous';
    } else if (projects.length === 1) {
      targetProject = projects[0];
      projectResolution = 'resolved';
    } else if (projects.length === 0) {
      targetProject = null;
      projectResolution = 'new_app_required';
    } else {
      targetProject = null;
      projectResolution = 'ambiguous';
    }

    const featureCheck = UnifiedStudioEngine.findMatchingFeatureInProject(targetProject, objectiveText);
    const { primary, subTasks } = this.selectExecutionMode(intent, objectiveText, Boolean(targetProject));

    const requiresDatabaseChange = /\b(database|sql|postgres|schema|table|column|migration|firestore)\b/i.test(lower);
    const requiresMigration = /\b(migrat|alter\s+table|schema\s+change|upgrade\s+version)\b/i.test(lower);
    const requiresCheckpoint = Boolean(targetProject);

    const affectedModules =
      featureCheck.matchedFiles.length > 0
        ? featureCheck.matchedFiles
        : featureCheck.reusableModules.slice(0, 4);

    // Detect conflicting requirements against existing USER_DECISION items
    const conflictingRequirements: string[] = [];
    if (targetProject) {
      const negatesOffline = /\bremove\s+offline\b|\bno\s+offline\b/i.test(lower);
      const hasOfflineDecision = targetProject.decisions.some((d) => /\boffline\b/i.test(d));
      if (negatesOffline && hasOfflineDecision) {
        conflictingRequirements.push('Conflicts with existing decision requiring offline capability.');
      }
    }

    const clarificationNeeded =
      objectiveText.trim().length < 6 || conflictingRequirements.length > 0;

    const verificationCriteria: string[] = [];
    if (primary === 'BUG_FIX') {
      verificationCriteria.push('Confirm reported error no longer reproduces in Preview.');
    } else if (primary === 'DEPLOYMENT') {
      verificationCriteria.push('Verify HTTPS readiness and live API endpoint reachability.');
    } else if (primary === 'FINALIZATION' || primary === 'VERSION_UPDATE') {
      verificationCriteria.push('Verify manifest checksum and generated ZIP contents.');
    } else {
      verificationCriteria.push('Verify changes render cleanly in Live Preview without runtime errors.');
    }
    if (featureCheck.exists) {
      verificationCriteria.push('Confirm existing feature was enhanced without creating duplicate files.');
    }

    return {
      affectedProjectId: targetProject?.id || null,
      projectResolution,
      featureAlreadyExists: featureCheck.exists,
      reusableComponents: featureCheck.reusableModules,
      duplicateRisk: featureCheck.exists,
      affectedModules: affectedModules.length > 0 ? affectedModules : ['modules/001_domain_features'],
      requiresDatabaseChange,
      requiresMigration,
      requiresCheckpoint,
      executionMode: primary,
      subTasks,
      verificationRequired: verificationCriteria,
      conflictingRequirements,
      clarificationNeeded,
      clarificationQuestion:
        conflictingRequirements[0] ||
        (objectiveText.trim().length < 6 ? 'Specify what should be built or updated.' : undefined),
    };
  }

  /**
   * 2 & 6. M2ChatTaskExtractionEngine — Extract ONLY Relevant Structured Task Package
   * Filters out greetings, casual chat, noise, repeated text, and unrelated prior tasks.
   */
  public static extractTaskPackage(params: {
    messages: readonly ChatMessage[];
    focusedContent?: string;
    titleHint?: string;
    explicitLanguage?: string;
    activeProject?: UnifiedStudioProject | null;
    projects?: readonly UnifiedStudioProject[];
  }): StructuredTaskPackage {
    const projects = params.projects ?? UnifiedStudioEngine.getProjects();
    const activeProject = params.activeProject ?? UnifiedStudioEngine.getActiveProject();
    const messages = params.messages || [];

    // Identify anchor query from focusedContent or latest non-meta user development message
    const nonMetaUsers = [...messages]
      .reverse()
      .filter(
        (m) =>
          m.role === 'user' &&
          !isCasualNoise(m.content) &&
          !/^(?:send\s+(?:this\s+)?to\s+dev(?:elopment)?(?:\s+env)?|push\s+(?:this\s+)?to\s+dev(?:\s+env)?|execute|run\s+it)[.!]?$/i.test(
            m.content.trim()
          )
      );

    const anchorText =
      params.focusedContent?.trim() ||
      nonMetaUsers[0]?.content?.trim() ||
      messages[messages.length - 1]?.content?.trim() ||
      params.titleHint ||
      'Development Task';

    const anchorTokens = extractTopicTokens(anchorText);

    // Filter messages strictly to the coherent topic cluster (excluding unrelated earlier tasks & casual noise)
    const relevantMessages: ChatMessage[] = [];
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (!m || !m.content || isCasualNoise(m.content)) continue;

      // Skip bare control commands ("Send this to Dev", "Execute", "Pause")
      if (
        m.role === 'user' &&
        /^(?:send\s+(?:this\s+)?to\s+dev(?:elopment)?(?:\s+env)?|push\s+(?:this\s+)?to\s+dev(?:\s+env)?|execute|run\s+it|pause|stop|i\s+will\s+continue\s+tomorrow)[.!]?$/i.test(
          m.content.trim()
        )
      ) {
        continue;
      }

      const mTokens = extractTopicTokens(m.content);
      const sim = jaccardSimilarity(anchorTokens, mTokens);

      // Keep if close to anchor topic OR within the immediate latest 2 turns when similarity isn't zero
      const distanceFromEnd = messages.length - 1 - i;
      if (sim >= 0.14 || (distanceFromEnd <= 2 && anchorTokens.size <= 3)) {
        relevantMessages.unshift(m);
      } else if (relevantMessages.length >= 2) {
        // Topic boundary reached -> stop absorbing unrelated earlier tasks (TEST 9!)
        break;
      }
      if (relevantMessages.length >= 6) break;
    }

    const userRequirements: string[] = [];
    const acceptedDecisions: string[] = [];
    const relevantContext: string[] = [];
    const constraints: string[] = [];

    for (const m of relevantMessages) {
      const lines = m.content
        .split('\n')
        .map(normalizeLine)
        .filter((l) => l.length > 6 && !isCasualNoise(l));

      if (m.role === 'user') {
        for (const line of lines) {
          const low = line.toLowerCase();
          if (/\b(approve|approved|accept(?:ed)?|go\s+with|confirm(?:ed)?|we\s+will\s+use)\b/i.test(low)) {
            if (!acceptedDecisions.includes(line)) acceptedDecisions.push(line);
          } else if (/\b(must\s+not|never|do\s+not|without|only|limit|constraint)\b/i.test(low)) {
            if (!constraints.includes(line)) constraints.push(line);
            if (!userRequirements.includes(line)) userRequirements.push(line);
          } else {
            if (!userRequirements.includes(line)) userRequirements.push(line);
          }
        }
      } else {
        // Assistant messages stay strictly as AI_RECOMMENDATION context, NEVER promoted to USER_DECISION
        for (const line of lines.slice(0, 4)) {
          if (!/^```/.test(line) && !relevantContext.includes(line)) {
            relevantContext.push(line);
          }
        }
      }
    }

    if (userRequirements.length === 0 && anchorText.trim()) {
      userRequirements.push(normalizeLine(anchorText.split('\n')[0] || anchorText).slice(0, 220));
    }

    const combinedSignal = [anchorText, ...userRequirements, ...acceptedDecisions].join('\n');
    const intentClassification = this.classifyConversationIntent(anchorText, {
      projects,
      activeProject,
    });

    const analysis = this.analyzeTask({
      intent: intentClassification.intent,
      objectiveText: combinedSignal,
      projects,
      activeProject,
      explicitProjectNameHint: params.titleHint,
    });

    const resolvedProject =
      analysis.affectedProjectId
        ? projects.find((p) => p.id === analysis.affectedProjectId) || null
        : null;

    // Merge project's persisted decisions/requirements cleanly (strictly isolated to resolvedProject)
    const projectDecisions = resolvedProject ? resolvedProject.decisions.slice(-5) : [];
    const mergedDecisions = Array.from(new Set([...acceptedDecisions, ...projectDecisions])).slice(0, 8);

    // Derive crisp concise objective & title
    const rawFirstLine = normalizeLine(
      anchorText
        .split('\n')
        .find((l) => l.trim().length > 4 && !/^```/.test(l.trim())) || anchorText
    );
    const taskTitle =
      params.titleHint?.trim() && !/^chat\s+plan/i.test(params.titleHint.trim())
        ? params.titleHint.trim().slice(0, 72)
        : rawFirstLine.slice(0, 68) || 'Implementation Task';

    const objective =
      userRequirements[0]?.slice(0, 220) ||
      rawFirstLine.slice(0, 220) ||
      'Execute scoped development task.';

    // Detect payload kind (preserve code/json/cmd when pushed from block)
    const langLower = (params.explicitLanguage || '').toLowerCase();
    let payloadKind: DevIntakeKind = 'chat_plan';
    if (langLower === 'cmd' || langLower === 'm2cmd' || /\bM2-CMD-/i.test(anchorText)) {
      payloadKind = 'cmd';
    } else if (langLower === 'json' || anchorText.trim().startsWith('{')) {
      try {
        JSON.parse(anchorText.trim());
        payloadKind = 'json';
      } catch {
        payloadKind = 'chat_plan';
      }
    } else if (
      (langLower && langLower !== 'markdown' && langLower !== 'text') ||
      /<!doctype html|<html|export\s+(?:default|function|const|class)\s+/i.test(anchorText)
    ) {
      payloadKind = 'code';
    }

    const reuseNote = analysis.featureAlreadyExists
      ? `Existing matching module found (${analysis.affectedModules.join(', ')}). Upgrade in place and reuse existing structure.`
      : analysis.reusableComponents.length > 0
      ? `Reuse existing modules (${analysis.reusableComponents.slice(0, 3).join(', ')}); avoid duplicating systems.`
      : 'Use minimal implementation scope matching existing project conventions.';

    if (analysis.featureAlreadyExists && !constraints.some((c) => /duplicate/i.test(c))) {
      constraints.unshift('Do not create duplicate modules; upgrade the existing implementation in place.');
    }

    const riskLevel: 'low' | 'medium' | 'high' =
      analysis.requiresDatabaseChange || analysis.requiresMigration || analysis.executionMode === 'SECURITY_HARDENING'
        ? 'high'
        : analysis.executionMode === 'ARCHITECTURE_MODIFICATION' || analysis.executionMode === 'DEPLOYMENT'
        ? 'medium'
        : 'low';

    const riskReason =
      riskLevel === 'high'
        ? 'Involves database/schema/security-sensitive logic.'
        : riskLevel === 'medium'
        ? 'Modifies core architecture or live deployment state.'
        : 'Scoped UI or feature update within isolated workspace.';

    // Build clean executable instruction (distilled, pure instruction only — no greetings or conversational noise)
    const executableInstruction =
      payloadKind === 'cmd'
        ? sanitizeCmdInstructionPayload(anchorText)
        : payloadKind === 'code' || payloadKind === 'json'
        ? anchorText.trim()
        : [
            `TASK: ${taskTitle}`,
            `MODE: ${analysis.executionMode}`,
            `OBJECTIVE: ${objective}`,
            userRequirements.length > 0 ? `REQUIREMENTS:\n- ${userRequirements.slice(0, 5).join('\n- ')}` : '',
            mergedDecisions.length > 0 ? `APPROVED DECISIONS:\n- ${mergedDecisions.slice(0, 4).join('\n- ')}` : '',
            constraints.length > 0 ? `CONSTRAINTS:\n- ${constraints.slice(0, 4).join('\n- ')}` : '',
            `SCOPE RULE: ${reuseNote}`,
          ]
            .filter(Boolean)
            .join('\n\n');

    return {
      projectId: resolvedProject?.id || null,
      projectName:
        resolvedProject?.name ||
        (analysis.projectResolution === 'new_app_required' ? 'New App' : 'Select Target Project'),
      projectVersion: resolvedProject?.version || '0.1.0',
      projectResolution: analysis.projectResolution,
      taskId: `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      taskTitle,
      taskType: intentClassification.intent,
      objective,
      requirements: userRequirements.slice(0, 8),
      acceptedDecisions: mergedDecisions,
      relevantContext: relevantContext.slice(0, 4),
      existingImplementation: {
        reuseExisting: analysis.featureAlreadyExists || analysis.reusableComponents.length > 0,
        matchedFiles: analysis.featureAlreadyExists ? analysis.affectedModules : [],
        reusableModules: analysis.reusableComponents.slice(0, 5),
        note: reuseNote,
      },
      constraints: constraints.slice(0, 6),
      dependencies: resolvedProject ? [`platform:${resolvedProject.platform}`] : [],
      affectedModules: analysis.affectedModules,
      expectedOutcome: `${taskTitle} completed and verified for ${resolvedProject?.name || 'target project'}.`,
      verificationCriteria: analysis.verificationRequired,
      riskAssessment: {
        level: riskLevel,
        reason: riskReason,
      },
      executionMode: analysis.executionMode,
      subTasks: analysis.subTasks,
      payloadKind,
      executableInstruction,
      createdAt: Date.now(),
    };
  }
}
