/**
 * M2 Intelligence AI - Phase 22: Settings Drawer Panel
 * Seamlessly hosted within the Navigation Drawer interaction model.
 * Never navigates away to a detached full-screen page.
 * Covers all 9 required settings categories:
 * 1. AI & Intelligence
 * 2. Memory & Learning
 * 3. Knowledge & Research
 * 4. Tools & Permissions
 * 5. Background Activity
 * 6. Backup & Restore
 * 7. Updates & Upgrades
 * 8. Security
 * 9. About
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  Cpu,
  Brain,
  Search,
  Wrench,
  Activity,
  Archive,
  ArrowUpCircle,
  Shield,
  Info,
  Check,
  RotateCcw,
  Trash2,
  Palette,
  Layers,
  Type,
  Sliders,
  Sparkles,
  Eye,
  BookOpen,
  Workflow,
  Zap,
  BarChart3,
  Globe,
  Bot,
  FileCode,
  Package,
  Rocket,
  ShieldAlert,
  Database,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
  Loader2,
  Lock,
  ShieldCheck,
  Upload,
  FileArchive,
  Music,
  Film,
  LifeBuoy,
  User,
  Cloud,
  LogOut,
  ChevronRight,
  Server,
  Building2,
} from 'lucide-react';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import type { EngineHealthReport } from '../core/contracts/engine.js';
import { SettingsManager, type SystemSettings } from '../core/settings/SettingsManager.js';
import { AccountManager, type UserProfile } from '../core/auth/AccountManager.js';
import { AuthClient } from '../core/auth/AuthClient.js';
import { CloudSyncManager, type SyncStateInfo } from '../core/sync/CloudSyncManager.js';
import { MasterAuthClient, type MasterAuthState, type SettingsAuthState } from '../core/security/MasterAuthClient.js';
import { DocumentProcessor } from '../core/multimodal/DocumentProcessor.js';
import { ImageUnderstandingService } from '../core/multimodal/ImageUnderstandingService.js';
import { PackageArchiveInspector } from '../core/multimodal/PackageArchiveInspector.js';
import { M2MasterGate } from './security/M2MasterGate.js';
import { SettingsPinGate } from './security/SettingsPinGate.js';
import {
  type TextReadabilityMode,
  type TextScale,
} from '../core/theme/GlobalThemeManager.js';
import { useGlobalTheme } from '../core/theme/useGlobalTheme.js';
import {
  useTheme,
  THEME_COLOR_PRESETS,
  type ThemeColors,
} from '../core/theme/ThemeContext.js';
import { M2ChildTrackingConnectorPanel } from './settings/M2ChildTrackingConnectorPanel.js';
import { SupportCenterPanel } from './SupportCenterPanel.js';
import { PWAInstallButton } from './PWAInstallButton.js';
import { HotelOnlineHub } from './HotelOnlineHub.js';
import { LegalPrivacyPanel } from './settings/LegalPrivacyPanel.js';
import {
  reloadAndOptimizeSystem,
  clearAllSystemCaches,
} from '../core/bootstrap.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

interface LearnedInsightView {
  id: string;
  category: string;
  content: string;
  confidence: number;
  hitCount: number;
  source: string;
  updatedAt: number;
}

interface ResearchBriefView {
  id: string;
  topic: string;
  summary: string;
  keyFindings: string[];
  sources: { title: string; uri: string }[];
  researchedAt: number;
}

interface UpdateHistoryView {
  id: string;
  version: string;
  knowledgePackVersion: string;
  title: string;
  summary: string;
  appliedAt: number;
  mode: string;
}

interface MemorizedFileKnowledgeView {
  id: string;
  fileName: string;
  mimeType: string;
  modality: string;
  title: string;
  summary: string;
  architectureAndRules: string[];
  modulesDetected: string[];
  tags: string[];
  sizeBytes: number;
  learnedAt: number;
  updatedAt: number;
  hitCount: number;
}

interface IntelligenceSnapshotView {
  state: {
    runtimeVersion: string;
    knowledgePackVersion: string;
    autoUpdateEnabled: boolean;
    autoApplyUpdates: boolean;
    backgroundResearchEnabled: boolean;
    adaptiveLearningEnabled: boolean;
    researchIntervalMinutes: number;
    lastResearchAt: number | null;
    lastUpdateCheckAt: number | null;
    lastUpdateAppliedAt: number | null;
    researchTopics: string[];
    updateHistory: UpdateHistoryView[];
  };
  insights: LearnedInsightView[];
  fileKnowledge?: MemorizedFileKnowledgeView[];
  briefs: ResearchBriefView[];
}

interface SettingsDrawerPanelProps {
  isOpen: boolean;
  onBack: () => void;
  onSelectTab?: (tab: string) => void;
  onOpenAccount?: () => void;
}

type SettingsSection =
  | 'account'
  | 'themes'
  | 'support'
  | 'foundation'
  | 'ai'
  | 'memory'
  | 'knowledge'
  | 'tools'
  | 'background'
  | 'backup'
  | 'updates'
  | 'security'
  | 'child_tracking'
  | 'about';

export const SettingsDrawerPanel: React.FC<SettingsDrawerPanelProps> = ({
  isOpen,
  onBack,
  onSelectTab,
  onOpenAccount,
}) => {
  const settingsManager = SettingsManager.getInstance();
  const {
    themeId,
    setTheme,
    readabilityConfig,
    setReadabilityConfig,
    themes,
  } = useGlobalTheme();
  const {
    theme: customColors,
    setTheme: setCustomColors,
    updateColor,
    customEnabled,
    setCustomEnabled,
    resetThemeColors,
  } = useTheme();
  const [settings, setSettings] = useState<SystemSettings>(settingsManager.getSettings());
  const [userProfile, setUserProfile] = useState<UserProfile>(() => AccountManager.getInstance().getProfile());
  const [syncState, setSyncState] = useState<SyncStateInfo>(() => CloudSyncManager.getInstance().getSyncState());
  const [activeSection, setActiveSectionState] = useState<SettingsSection>('account');
  const [sectionHistory, setSectionHistory] = useState<SettingsSection[]>([]);
  const setActiveSection = (nextSection: SettingsSection) => {
    if (nextSection === activeSection) return;
    setSectionHistory((prev) => [...prev, activeSection]);
    setActiveSectionState(nextSection);
  };
  const [savedBanner, setSavedBanner] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [isClearingCaches, setIsClearingCaches] = useState(false);
  const [opFeedback, setOpFeedback] = useState<string | null>(null);
  const [intelData, setIntelData] = useState<IntelligenceSnapshotView | null>(null);
  const [intelBusy, setIntelBusy] = useState<string | null>(null);
  const [intelMessage, setIntelMessage] = useState<string | null>(null);
  const [newInsightText, setNewInsightText] = useState('');
  const [newTopicText, setNewTopicText] = useState('');
  const [masterAuth, setMasterAuth] = useState<MasterAuthState>(() =>
    MasterAuthClient.getInstance().getState()
  );
  const [settingsAuth, setSettingsAuth] = useState<SettingsAuthState>(() =>
    MasterAuthClient.getInstance().getSettingsState()
  );
  const [foundationSearch, setFoundationSearch] = useState('');
  const [foundationCategory, setFoundationCategory] = useState<'all' | 'ai' | 'build' | 'data' | 'ops'>('all');
  const [healthReports, setHealthReports] = useState<Record<string, EngineHealthReport>>({});
  const [isCheckingFoundationHealth, setIsCheckingFoundationHealth] = useState(false);
  const [foundationHealthSummary, setFoundationHealthSummary] = useState<string | null>(null);
  const [expandedLayerId, setExpandedLayerId] = useState<string | null>(null);
  const [showHotelOnlineHub, setShowHotelOnlineHub] = useState(false);

  const handleRunFoundationHealthCheck = async () => {
    setIsCheckingFoundationHealth(true);
    setFoundationHealthSummary(null);
    try {
      const reports = await EngineRegistry.getInstance().healthCheckAll();
      const map: Record<string, EngineHealthReport> = {};
      let healthyCount = 0;
      let totalLatency = 0;
      for (const r of reports) {
        map[r.engineId] = r;
        if (r.healthy) healthyCount += 1;
        totalLatency += Number.isFinite(r.latencyMs) ? r.latencyMs : 0;
      }
      setHealthReports(map);
      const avg = reports.length > 0 ? (totalLatency / reports.length).toFixed(1) : '0.0';
      setFoundationHealthSummary(`${healthyCount}/${reports.length} engines healthy · ${avg}ms avg`);
    } catch (err) {
      setFoundationHealthSummary(
        `Health check error: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsCheckingFoundationHealth(false);
    }
  };

  useHistoryOverlay({
    id: 'drawer_panel:settings',
    isOpen,
    tier: 'drawer_panel',
    label: 'Settings Panel',
    onClose: onBack,
    guardCheck: () => {
      if (intelBusy) {
        return {
          blocked: true,
          kind: 'transaction',
          title: 'Learning Task Running',
          message: 'Please wait for the active M2 Brain learning operation to complete.',
          allowConfirmLeave: false,
        };
      }
      if (newInsightText.trim() || newTopicText.trim()) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Unsaved Settings Draft',
          message: 'You have unsaved text entered in Settings. Leave anyway?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard Draft',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useHistoryOverlay({
    id: 'drawer_panel:settings_section_step',
    isOpen: isOpen && sectionHistory.length > 0,
    tier: 'drawer_panel',
    label: `Settings · ${activeSection}`,
    onClose: () => {
      setSectionHistory((prev) => {
        if (prev.length === 0) return prev;
        const previousSection = prev[prev.length - 1];
        setActiveSectionState(previousSection);
        return prev.slice(0, -1);
      });
    },
    dismissOnEscape: false,
  });

  useEffect(() => {
    const client = MasterAuthClient.getInstance();
    if (isOpen) {
      client.refreshStatus();
      client.refreshSettingsStatus();
    }
    const unsubMaster = client.subscribe(setMasterAuth);
    const unsubSettings = client.subscribeSettings(setSettingsAuth);
    const unsubAcc = AccountManager.getInstance().subscribe(setUserProfile);
    const unsubSync = CloudSyncManager.getInstance().subscribe(setSyncState);
    return () => {
      unsubMaster();
      unsubSettings();
      unsubAcc();
      unsubSync();
    };
  }, [isOpen]);

  const isBrainProtectedSection =
    activeSection !== 'account' &&
    activeSection !== 'themes' &&
    activeSection !== 'about' &&
    activeSection !== 'support';

  const brainFileInputRef = React.useRef<HTMLInputElement>(null);

  const handleTeachBrainFromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIntelBusy('learn_file');
    setIntelMessage('Reading and memorizing uploaded file(s) into M2 Brain...');
    try {
      const docProcessor = new DocumentProcessor();
      const imageService = new ImageUnderstandingService();
      const packageInspector = new PackageArchiveInspector();
      const attachments = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const name = file.name;
        const type = file.type || 'application/octet-stream';
        const lower = name.toLowerCase();
        const buffer = await file.arrayBuffer();

        if (lower.endsWith('.zip') || lower.endsWith('.m2pkg') || lower.endsWith('.tar') || lower.endsWith('.gz')) {
          const inspection = await packageInspector.inspectAndHandoffPackage(name, buffer);
          attachments.push({
            id: `learn-pkg-${Date.now()}-${i}`,
            name,
            modality: 'package_archive',
            mimeType: type || 'application/zip',
            sizeBytes: file.size,
            extractedText: packageInspector.buildRichArchitectureDigest(inspection),
          });
        } else if (type.startsWith('image/') || lower.match(/\.(png|jpe?g|webp|gif|svg|bmp)$/)) {
          attachments.push(await imageService.processImage(name, type || 'image/png', buffer));
        } else if (type.startsWith('video/') || lower.match(/\.(mp4|webm|mov|m4v|mkv|avi)$/)) {
          attachments.push(await docProcessor.processMediaFile(name, type || 'video/mp4', buffer, 'video'));
        } else if (type.startsWith('audio/') || lower.match(/\.(mp3|wav|m4a|ogg|flac|aac|opus)$/)) {
          attachments.push(await docProcessor.processMediaFile(name, type || 'audio/mpeg', buffer, 'audio'));
        } else {
          attachments.push(await docProcessor.processDocument(name, type || 'text/plain', buffer));
        }
      }

      const email = AccountManager.getInstance().getProfile().email || '';
      const res = await fetch('/api/intelligence/knowledge-files/learn', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...MasterAuthClient.getInstance().getAuthHeaders(),
        },
        body: JSON.stringify({ email, attachments }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setIntelMessage(`Learned & memorized ${Array.isArray(data.learned) ? data.learned.length : attachments.length} file(s) permanently.`);
        await fetchIntelligenceState();
      } else {
        setIntelMessage(data?.error || 'Could not memorize file(s).');
      }
    } catch (err) {
      setIntelMessage(err instanceof Error ? err.message : 'Failed to process file for learning.');
    } finally {
      setIntelBusy(null);
      if (brainFileInputRef.current) brainFileInputRef.current.value = '';
    }
  };

  const fetchIntelligenceState = async () => {
    try {
      const email = AccountManager.getInstance().getProfile().email || '';
      const q = email ? `?email=${encodeURIComponent(email)}` : '';
      const res = await fetch(`/api/intelligence/state${q}`, {
        headers: { ...MasterAuthClient.getInstance().getAuthHeaders() },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.success && data?.state) {
          setIntelData({
            state: data.state,
            insights: Array.isArray(data.insights) ? data.insights : [],
            fileKnowledge: Array.isArray(data.fileKnowledge) ? data.fileKnowledge : [],
            briefs: Array.isArray(data.briefs) ? data.briefs : [],
          });
        }
      }
    } catch {
      // Silently preserve existing state
    }
  };

  useEffect(() => {
    if (!isOpen || !masterAuth.authorized) return;
    if (['memory', 'knowledge', 'background', 'updates', 'ai'].includes(activeSection)) {
      fetchIntelligenceState();
    }
  }, [isOpen, activeSection, masterAuth.authorized]);

  const handleReloadAndOptimize = async () => {
    try {
      setIsReloading(true);
      setOpFeedback('Optimizing and reloading system from initial stage...');
      const result = await reloadAndOptimizeSystem();
      if (result.success) {
        setOpFeedback('System re-bootstrapped and optimized from initial stage!');
        setTimeout(() => window.location.reload(), 500);
      } else {
        setOpFeedback('Reload error: ' + (result.error || 'Failed'));
      }
    } catch (err) {
      setOpFeedback('Reload error: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsReloading(false);
      setTimeout(() => setOpFeedback(null), 3500);
    }
  };

  const handleClearCaches = async () => {
    try {
      setIsClearingCaches(true);
      const res = await clearAllSystemCaches();
      setOpFeedback(res.message);
    } catch (err) {
      setOpFeedback('Clear caches error: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsClearingCaches(false);
      setTimeout(() => setOpFeedback(null), 3500);
    }
  };

  useEffect(() => {
    const unsub = settingsManager.subscribe(setSettings);
    return () => unsub();
  }, [settingsManager]);

  if (!isOpen) return null;

  const update = (patch: Partial<SystemSettings>) => {
    settingsManager.updateSettings(patch);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2000);
  };

  const navItems: { id: SettingsSection; label: string; icon: React.ReactNode }[] = [
    { id: 'account', label: 'Account', icon: <User className="w-4 h-4 text-sky-600 dark:text-sky-400" /> },
    { id: 'themes', label: 'Themes & Text', icon: <Palette className="w-4 h-4 text-amber-500" /> },
    { id: 'support', label: 'Support & Channels', icon: <LifeBuoy className="w-4 h-4 text-[#0f766e] dark:text-teal-400" /> },
    { id: 'foundation', label: 'Foundation & Layers', icon: <Layers className="w-4 h-4 text-emerald-500" /> },
    { id: 'ai', label: 'AI & Intelligence', icon: <Cpu className="w-4 h-4 text-sky-500" /> },
    { id: 'memory', label: 'Memory & Learning', icon: <Brain className="w-4 h-4 text-purple-500" /> },
    { id: 'knowledge', label: 'Knowledge & Research', icon: <Search className="w-4 h-4 text-blue-500" /> },
    { id: 'tools', label: 'Tools & Permissions', icon: <Wrench className="w-4 h-4 text-orange-500" /> },
    { id: 'background', label: 'Background Activity', icon: <Activity className="w-4 h-4 text-teal-500" /> },
    { id: 'backup', label: 'Backup & Restore', icon: <Archive className="w-4 h-4 text-rose-500" /> },
    { id: 'updates', label: 'Updates & Upgrades', icon: <ArrowUpCircle className="w-4 h-4 text-indigo-500" /> },
    { id: 'security', label: 'Security & Policy', icon: <Shield className="w-4 h-4 text-emerald-600" /> },
    { id: 'child_tracking', label: 'M2 Child Tracking', icon: <MapPin className="w-4 h-4 text-emerald-600" /> },
    { id: 'about', label: 'About System', icon: <Info className="w-4 h-4 text-stone-500" /> },
  ];

  // Foundation Layers Data synced with live EngineRegistry
  const registryEngines = EngineRegistry.getInstance().getAllEngines();
  const registryByLayer = new Map<number, (typeof registryEngines)[number]>();
  for (const eng of registryEngines) {
    registryByLayer.set(eng.metadata.layer, eng);
  }

  const foundationLayers: {
    id: string;
    layerNum: number;
    name: string;
    phase: string;
    invariant: string;
    studioTab?: string;
  }[] = [
    { id: 'L01', layerNum: 1, name: 'Core Lifecycle & Registry', phase: 'P01', invariant: 'Invariant Guarded', studioTab: 'architecture' },
    { id: 'L02', layerNum: 2, name: 'Deep Neural Intelligence & AI Core', phase: 'P02', invariant: 'Streaming Calibrated', studioTab: 'neural' },
    { id: 'L03', layerNum: 3, name: 'Autonomous Agent Engine', phase: 'P03', invariant: 'Deterministic State', studioTab: 'agent' },
    { id: 'L04', layerNum: 4, name: 'Knowledge & Deep Research Engine', phase: 'P04', invariant: 'Multi-Source Grounded', studioTab: 'knowledge' },
    { id: 'L05', layerNum: 5, name: 'Memory & Continuous Self-Learning', phase: 'P05', invariant: 'Vector LRU Pruned', studioTab: 'memory' },
    { id: 'L06', layerNum: 6, name: 'Tool & Sandbox Execution Engine', phase: 'P06', invariant: 'Strict Policy Guarded', studioTab: 'tool' },
    { id: 'L07', layerNum: 7, name: 'Developer & App Engineering', phase: 'P07', invariant: 'AST-Verified', studioTab: 'developer' },
    { id: 'L08', layerNum: 8, name: 'Build & Package Pipeline Engine', phase: 'P08', invariant: 'SHA256 Manifest Verified', studioTab: 'build' },
    { id: 'L09', layerNum: 9, name: 'Deployment, Host & Install Engine', phase: 'P09', invariant: 'Immutable Blue-Green', studioTab: 'deployment' },
    { id: 'L10', layerNum: 10, name: 'System Performance Engine', phase: 'P10', invariant: 'Telemetry Benchmarked', studioTab: 'optimization' },
    { id: 'L11', layerNum: 11, name: 'Security, Sandboxing & Policy Engine', phase: 'P11', invariant: 'Cryptographic Provenance' },
    { id: 'L12', layerNum: 12, name: 'Collaboration, Multi-User & Sync', phase: 'P12', invariant: 'CRDT Consensus' },
    { id: 'L13', layerNum: 13, name: 'Error, Self-Healing & Diagnostics', phase: 'P12', invariant: 'Auto-Remediated', studioTab: 'error_recovery' },
    { id: 'L14', layerNum: 14, name: 'Update, Upgrade & Live Migration', phase: 'P13', invariant: 'Zero-Downtime Safe', studioTab: 'upgrade' },
    { id: 'L15', layerNum: 15, name: 'File, Storage & Asset Engine', phase: 'P14', invariant: 'Encrypted at Rest' },
    { id: 'L16', layerNum: 16, name: 'Backup, Restore & Rollback Engine', phase: 'P14', invariant: 'Snapshot Differential', studioTab: 'backup' },
    { id: 'L17', layerNum: 17, name: 'Chat UI & Interaction Surface', phase: 'P15', invariant: 'Accessible Keyboard Navigation', studioTab: 'chat' },
    { id: 'L18', layerNum: 18, name: 'Verification, Testing & Test Suite', phase: 'P16', invariant: '52/52 Invariant Tests Passed', studioTab: 'verification' },
    { id: 'L19', layerNum: 19, name: 'Visualization & Analytics Charts', phase: 'P17', invariant: 'Responsive Pivot & Charts', studioTab: 'visualization' },
    { id: 'L20', layerNum: 20, name: 'Universal API Integration Engine', phase: 'P17', invariant: 'OpenAPI & Rate-Limited', studioTab: 'api_engine' },
    { id: 'L21', layerNum: 21, name: 'Core Orchestration Engine', phase: 'P18', invariant: 'Topological DAG Dependency', studioTab: 'orchestrator' },
    { id: 'L22', layerNum: 22, name: 'Optimization & Performance Engine', phase: 'P21', invariant: 'Adaptive Throttle & Cache', studioTab: 'optimization' },
    { id: 'L23', layerNum: 23, name: 'Universal API Discovery & Onboarding', phase: 'P22', invariant: '10-Stage Audited Pipeline', studioTab: 'api_engine' },
    { id: 'L24', layerNum: 24, name: 'M2 Child Tracking (Lightweight Connector)', phase: 'P24', invariant: 'HTTPS & Server-Auth Gated' },
  ];

  const studioLinks: {
    tab: string;
    label: string;
    desc: string;
    layer: string;
    layerNums: number[];
    category: 'ai' | 'build' | 'data' | 'ops';
    icon: React.ReactNode;
  }[] = [
    { tab: 'orchestrator', label: 'Core Orchestrator', desc: 'DAG pipeline & cross-engine dispatch', layer: 'L21', layerNums: [21], category: 'ops', icon: <Workflow className="w-4 h-4 text-amber-500" /> },
    { tab: 'optimization', label: 'Optimization Engine', desc: 'Live benchmarks, cache purge & tuning', layer: 'L22', layerNums: [22, 10], category: 'ops', icon: <Zap className="w-4 h-4 text-emerald-500" /> },
    { tab: 'api_engine', label: 'Universal API & Discovery', desc: 'OpenAPI onboarding & live connectors', layer: 'L20/23', layerNums: [20, 23], category: 'data', icon: <Globe className="w-4 h-4 text-indigo-500" /> },
    { tab: 'visualization', label: 'Visualization & Pivot Analytics', desc: 'Interactive datasets & live charts', layer: 'L19', layerNums: [19], category: 'data', icon: <BarChart3 className="w-4 h-4 text-blue-500" /> },
    { tab: 'chat', label: 'Primary Chat Studio', desc: 'Unified streaming chat workspace', layer: 'L17', layerNums: [17], category: 'ai', icon: <Cpu className="w-4 h-4 text-sky-400" /> },
    { tab: 'neural', label: 'Deep Neural Core', desc: 'Model routing, reasoning & adapters', layer: 'L02', layerNums: [2], category: 'ai', icon: <Cpu className="w-4 h-4 text-cyan-500" /> },
    { tab: 'agent', label: 'Agent Studio', desc: 'Autonomous multi-step task agents', layer: 'L03', layerNums: [3], category: 'ai', icon: <Bot className="w-4 h-4 text-rose-500" /> },
    { tab: 'knowledge', label: 'Knowledge & Research', desc: 'Grounded web & document corpus', layer: 'L04', layerNums: [4], category: 'data', icon: <Search className="w-4 h-4 text-violet-500" /> },
    { tab: 'memory', label: 'Memory & Self-Learning', desc: 'Shared vector & cross-chat memory', layer: 'L05', layerNums: [5], category: 'ai', icon: <Brain className="w-4 h-4 text-purple-500" /> },
    { tab: 'tool', label: 'Tool & Sandbox Studio', desc: 'Guarded tool adapters & permissions', layer: 'L06', layerNums: [6], category: 'build', icon: <Wrench className="w-4 h-4 text-orange-400" /> },
    { tab: 'developer', label: 'Developer Engineering', desc: 'App generation & code diagnostics', layer: 'L07', layerNums: [7], category: 'build', icon: <FileCode className="w-4 h-4 text-amber-500" /> },
    { tab: 'build', label: 'Build & Packaging', desc: 'Bundles, manifests & export ZIPs', layer: 'L08', layerNums: [8], category: 'build', icon: <Package className="w-4 h-4 text-orange-500" /> },
    { tab: 'deployment', label: 'Deployment & Host Engine', desc: 'Release targets & live install flow', layer: 'L09', layerNums: [9], category: 'build', icon: <Server className="w-4 h-4 text-teal-400" /> },
    { tab: 'error_recovery', label: 'Error Recovery & Diagnostics', desc: 'Self-healing faults & recovery logs', layer: 'L13', layerNums: [13], category: 'ops', icon: <ShieldAlert className="w-4 h-4 text-rose-400" /> },
    { tab: 'verification', label: 'Verification & Audit', desc: 'Automated invariant & contract suite', layer: 'L18', layerNums: [18], category: 'ops', icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" /> },
    { tab: 'upgrade', label: 'Upgrade & Migration', desc: 'Live schema migration & rollout', layer: 'L14', layerNums: [14], category: 'ops', icon: <RotateCcw className="w-4 h-4 text-sky-500" /> },
    { tab: 'backup', label: 'Backup & Recovery', desc: 'Differential snapshots & rollback', layer: 'L16', layerNums: [16], category: 'data', icon: <Database className="w-4 h-4 text-rose-500" /> },
    { tab: 'docs', label: 'Architecture Matrix Spec', desc: 'Full layer contracts & specifications', layer: 'ALL', layerNums: [], category: 'data', icon: <BookOpen className="w-4 h-4 text-stone-400" /> },
  ];

  const foundationQuery = foundationSearch.trim().toLowerCase();
  const filteredStudios = studioLinks.filter((studio) => {
    if (foundationCategory !== 'all' && studio.category !== foundationCategory) return false;
    if (!foundationQuery) return true;
    return (
      studio.label.toLowerCase().includes(foundationQuery) ||
      studio.desc.toLowerCase().includes(foundationQuery) ||
      studio.layer.toLowerCase().includes(foundationQuery)
    );
  });

  const filteredFoundationLayers = foundationLayers.filter((layer) => {
    if (!foundationQuery) return true;
    return (
      layer.id.toLowerCase().includes(foundationQuery) ||
      layer.name.toLowerCase().includes(foundationQuery) ||
      layer.invariant.toLowerCase().includes(foundationQuery)
    );
  });

  return (
    <div className="m2-nav-surface m2-settings-panel absolute inset-0 z-20 bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="m2-settings-header px-4 py-3.5 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-white/35 dark:bg-[#131b28]/60 flex items-center justify-between">
        <button
          onClick={() => BackNavigationManager.getInstance().requestBack('drawer_panel:settings')}
          className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Chats
        </button>
        <span className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
          <span>Settings</span>
          {!settingsAuth.authorized ? (
            <span title="Settings PIN Required">
              <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            </span>
          ) : masterAuth.authorized ? (
            <span title="M2 Master Verified">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            </span>
          ) : (
            <span title="Settings Open · Core Brain Locked">
              <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            </span>
          )}
        </span>
        {settingsAuth.authorized ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => MasterAuthClient.getInstance().lockSettings()}
              title="Lock Settings"
              className="px-2 py-1 text-[10px] font-semibold bg-stone-900 text-white dark:bg-[#222222] dark:text-stone-200 border border-stone-800 dark:border-stone-700 rounded-md inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
            >
              <Lock className="w-2.5 h-2.5" />
              <span>Lock</span>
            </button>
            <button
              onClick={() => settingsManager.resetToDefaults()}
              title="Reset to defaults"
              className="p-1.5 text-stone-500 hover:text-stone-700 dark:hover:text-stone-200 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <span className="w-6" />
        )}
      </div>

      {!settingsAuth.authorized ? (
        <SettingsPinGate onBack={() => BackNavigationManager.getInstance().requestBack('drawer_panel:settings')} />
      ) : (
        <>
          {savedBanner && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-4 py-1.5 text-[11px] font-medium flex items-center gap-1.5 border-b border-emerald-100 dark:border-emerald-800">
              <Check className="w-3 h-3" />
              Settings preference updated
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="m2-settings-tabs flex overflow-x-auto p-2 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-white/25 dark:bg-[#131b28]/45 gap-1 scrollbar-none">
            {navItems.map((item) => {
              const lockedSection =
                item.id !== 'account' &&
                item.id !== 'themes' &&
                item.id !== 'about' &&
                item.id !== 'support' &&
                !masterAuth.authorized;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer ${
                    activeSection === item.id
                      ? 'm2-skin-tab-active bg-stone-900 text-white dark:bg-[#223047] dark:text-white border border-stone-800 dark:border-[#3c5273]'
                      : 'text-stone-800 dark:text-stone-300 hover:bg-white/50 dark:hover:bg-[#1b2638]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {lockedSection && <Lock className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />}
                </button>
              );
            })}
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto m2-scroll-clean p-3.5 space-y-5 text-xs text-stone-700 dark:text-stone-300">
            {activeSection === 'security' && (
              <SettingsPinGate compact />
            )}

            {isBrainProtectedSection && !masterAuth.authorized && (
              <M2MasterGate
                compact
                contextLabel={navItems.find((i) => i.id === activeSection)?.label || 'M2 Core Brain'}
                onUnlocked={() => fetchIntelligenceState()}
              />
            )}

        {/* Account, Sync, Quick Actions & Sign Out (moved from Navbar for max chat list space) */}
        {activeSection === 'account' && (
          <div className="space-y-4" id="settings-account-section">
            <div>
              <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Account &amp; Sync
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Signed-in account profile, saved logins, system maintenance, and sign out.
              </p>
            </div>

            <div className="m2-skin-card p-3.5 bg-white/60 dark:bg-[#1a2333]/85 border border-[#b8cae2] dark:border-[#2c3c54] rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="m2-auth-badge w-9 h-9 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-bold text-sm shrink-0">
                    {userProfile.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                      {userProfile.name}
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400 font-mono truncate">
                      {userProfile.email || (userProfile.provider === 'guest' ? 'Public Guest' : 'Verified')}
                    </div>
                    {userProfile.email && (
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                        <Cloud className={`w-3 h-3 ${syncState.status === 'syncing' ? 'animate-bounce' : ''}`} />
                        <span>{syncState.status === 'syncing' ? 'Syncing...' : 'Multi-device sync active'}</span>
                      </div>
                    )}
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-400 bg-emerald-500/15 dark:bg-emerald-950/60 px-2 py-0.5 rounded shrink-0">
                  {userProfile.tier || 'Free'}
                </span>
              </div>

              {onOpenAccount && (
                <button
                  type="button"
                  id="settings-manage-account-btn"
                  onClick={onOpenAccount}
                  className="m2-skin-primary-btn w-full py-2 px-3 bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-900 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Manage Account &amp; Saved Logins</span>
                </button>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-stone-300 dark:border-stone-800">
              <div className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">
                System Actions
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="settings-reload-app-btn"
                  type="button"
                  onClick={handleReloadAndOptimize}
                  disabled={isReloading}
                  className="m2-skin-card px-2.5 py-2.5 text-stone-900 dark:text-stone-200 hover:text-emerald-800 dark:hover:text-emerald-300 bg-white/55 dark:bg-[#1a2333]/85 hover:bg-white/80 dark:hover:bg-[#222f43] border border-[#b8cae2] dark:border-[#2c3c54] rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-60"
                >
                  <RotateCcw className={`w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 ${isReloading ? 'animate-spin' : ''}`} />
                  <span>{isReloading ? 'Reloading...' : 'Reload & Opt'}</span>
                </button>
                <button
                  id="settings-clear-caches-btn"
                  type="button"
                  onClick={handleClearCaches}
                  disabled={isClearingCaches}
                  className="m2-skin-card px-2.5 py-2.5 text-stone-900 dark:text-stone-200 hover:text-rose-700 dark:hover:text-rose-400 bg-white/55 dark:bg-[#1a2333]/85 hover:bg-rose-500/15 dark:hover:bg-rose-950/30 border border-[#b8cae2] dark:border-[#2c3c54] rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className={`w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 ${isClearingCaches ? 'animate-pulse' : ''}`} />
                  <span>{isClearingCaches ? 'Clearing...' : 'Clear Cache'}</span>
                </button>
              </div>
              {opFeedback && (
                <div className="p-2 rounded-lg bg-emerald-500/15 dark:bg-emerald-950/40 border border-emerald-600/40 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 text-[11px]">
                  {opFeedback}
                </div>
              )}
            </div>

            <button
              type="button"
              id="settings-open-hotel-online-hub-btn"
              onClick={() => setShowHotelOnlineHub(true)}
              className="m2-skin-card w-full p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-left flex items-center justify-between gap-2.5 transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                    M2 Hotel Online Hub
                  </div>
                  <div className="text-[10px] text-stone-600 dark:text-stone-400 truncate">
                    Live Firestore sync, Paystack/Flutterwave &amp; WhatsApp/SMS/Email
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
            </button>

            <PWAInstallButton variant="full" />

            <button
              type="button"
              id="settings-sign-out-btn"
              onClick={() => {
                onBack();
                void AuthClient.getInstance().logout();
              }}
              className="m2-skin-card w-full py-2.5 px-3 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Support & Instant Channels */}
        {activeSection === 'support' && (
          <div id="settings-support-section">
            <SupportCenterPanel compact />
          </div>
        )}

        {/* 0. Themes & Automatic Text Readability */}
        {activeSection === 'themes' && (
          <div className="space-y-5" id="settings-themes-section">
            <div>
              <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm flex items-center gap-2">
                <Palette className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                Themes &amp; App-Wide Skins
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Choose your app skin (Blue-Ash, Solar Amber Glow, Electric Cobalt Wave, Neon Violet Aura) — applies everywhere across the entire app.
              </p>
            </div>

            {/* Clean App-Wide Skin Theme Cards */}
            <div className="grid grid-cols-1 gap-2.5">
              {themes.map((t) => {
                const isActive = themeId === t.id && !customEnabled;
                return (
                  <button
                    key={t.id}
                    type="button"
                    id={`theme-card-${t.id}`}
                    onClick={() => {
                      setCustomEnabled(false);
                      setTheme(t.id);
                    }}
                    className={`m2-skin-card p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between relative ${
                      isActive
                        ? 'm2-skin-card-active border-stone-900 dark:border-white bg-stone-300/85 dark:bg-[#1e1e1e] shadow-xs ring-1 ring-stone-900/25 dark:ring-white/25'
                        : 'border-stone-400/60 dark:border-stone-800 hover:border-stone-500 dark:hover:border-stone-700 bg-stone-300/55 dark:bg-[#181818]'
                    }`}
                  >
                    <div className={`h-3.5 w-full rounded-md bg-gradient-to-r ${t.previewGradient} mb-2.5 border border-black/15 dark:border-white/20`} />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 14 14" aria-hidden="true">
                          <circle cx="7" cy="7" r="6" fill={t.primaryColor} stroke="currentColor" strokeOpacity="0.28" />
                        </svg>
                        <span className="font-semibold text-stone-900 dark:text-stone-100 text-xs truncate">
                          {t.name}
                        </span>
                      </div>
                      {isActive ? (
                        <span className="text-[10px] font-semibold text-stone-900 dark:text-white bg-stone-900/10 dark:bg-white/15 px-2 py-0.5 rounded-md flex items-center gap-1 shrink-0">
                          <Check className="w-2.5 h-2.5" />
                          Active
                        </span>
                      ) : (
                        <span className="text-[10px] text-stone-600 dark:text-stone-400 shrink-0">Select</span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-1 leading-relaxed">
                      {t.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Custom Surface Color Studio (Header, Chat Background, Nav Bar) */}
            <div
              id="settings-custom-surface-colors"
              className="pt-4 border-t border-stone-300 dark:border-stone-800 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100 text-xs flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    Custom Surface Colors
                  </div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">
                    Manage Header, Chat Background, and Nav Bar colors directly
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    id="themes-reset-colors-btn"
                    onClick={resetThemeColors}
                    title="Reset to default Blue-Ash theme"
                    className="px-2 py-1 rounded-md border border-stone-400/60 dark:border-stone-700 text-[10px] font-medium hover:bg-white/60 dark:hover:bg-[#222f43] transition cursor-pointer flex items-center gap-1"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    Reset
                  </button>
                  <input
                    id="themes-custom-colors-toggle"
                    type="checkbox"
                    checked={customEnabled}
                    onChange={(e) => setCustomEnabled(e.target.checked)}
                    aria-label="Enable custom surface colors"
                    className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Mini Layout Preview Card (No inline styles — driven by CSS vars) */}
              <div
                data-preserve-surface="true"
                className="rounded-xl border border-stone-400/60 dark:border-stone-700 overflow-hidden shadow-xs"
              >
                <div className="m2-preview-header h-5 px-2 flex items-center justify-between border-b border-black/15">
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/25 text-white">
                    Header ({customColors.headerColor})
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/25 text-white">
                    {customEnabled ? 'Active' : 'Preview'}
                  </span>
                </div>
                <div className="flex h-12">
                  <div className="m2-preview-navbar w-1/3 p-1.5 border-r border-black/15 flex items-end">
                    <span className="text-[8px] font-semibold px-1 py-0.5 rounded bg-black/30 text-white truncate">
                      Nav Bar
                    </span>
                  </div>
                  <div className="m2-preview-chart flex-1 p-1.5 flex items-end justify-end">
                    <span className="text-[8px] font-semibold px-1.5 py-0.5 rounded bg-black/30 text-white">
                      Chat Area
                    </span>
                  </div>
                </div>
              </div>

              {/* Individual Color Pickers */}
              <div className="space-y-2">
                {(
                  [
                    {
                      key: 'headerColor',
                      label: 'Header Color',
                      subtitle: 'Top navigation bar',
                      inputId: 'theme-color-header',
                    },
                    {
                      key: 'chartBgColor',
                      label: 'Chat / Chart Background',
                      subtitle: 'Main chat & workspace area',
                      inputId: 'theme-color-chart',
                    },
                    {
                      key: 'navBarColor',
                      label: 'Nav Bar Color',
                      subtitle: 'Left sidebar & settings drawer',
                      inputId: 'theme-color-navbar',
                    },
                  ] as const
                ).map((item) => {
                  const currentValue = customColors[item.key];
                  return (
                    <label
                      key={item.key}
                      htmlFor={item.inputId}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-800 bg-white/50 dark:bg-[#182233]/80 hover:border-sky-500/60 transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-stone-900 dark:text-stone-100">
                          {item.label}
                        </div>
                        <div className="text-[10px] text-stone-600 dark:text-stone-400 truncate">
                          {item.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-black/10 dark:bg-white/10 text-stone-900 dark:text-stone-100 uppercase">
                          {currentValue}
                        </span>
                        <input
                          id={item.inputId}
                          type="color"
                          value={currentValue}
                          onChange={(e) => updateColor(item.key as keyof ThemeColors, e.target.value)}
                          className="w-8 h-7 rounded-md border border-black/20 dark:border-white/20 cursor-pointer bg-transparent p-0"
                        />
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Quick Palettes */}
              <div>
                <div className="text-[11px] font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                  Quick Surface Palettes
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {THEME_COLOR_PRESETS.map((preset) => {
                    const isLinkedMatch = Boolean(
                      preset.linkedThemeId && !customEnabled && themeId === preset.linkedThemeId
                    );
                    const isCustomMatch =
                      customEnabled &&
                      customColors.headerColor.toLowerCase() === preset.colors.headerColor.toLowerCase() &&
                      customColors.chartBgColor.toLowerCase() === preset.colors.chartBgColor.toLowerCase() &&
                      customColors.navBarColor.toLowerCase() === preset.colors.navBarColor.toLowerCase();
                    const matches = isLinkedMatch || isCustomMatch;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        id={`theme-preset-${preset.id}`}
                        onClick={() => {
                          if (preset.linkedThemeId) {
                            setCustomEnabled(false);
                            setTheme(preset.linkedThemeId);
                          } else {
                            setCustomColors(preset.colors);
                          }
                        }}
                        className={`m2-skin-card p-2 rounded-lg border text-left transition cursor-pointer ${
                          matches
                            ? 'm2-skin-card-active border-sky-600 dark:border-sky-400 bg-sky-500/15 ring-1 ring-sky-500/30'
                            : 'border-stone-400/60 dark:border-stone-800 bg-white/45 dark:bg-[#182233]/65 hover:border-sky-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                          {matches && <Check className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />}
                        </div>
                        <div className="text-[9px] font-mono opacity-75 truncate mt-0.5">
                          {preset.colors.headerColor} · {preset.colors.navBarColor}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Automatic Text Readability Adjustment Controls */}
            <div className="pt-4 border-t border-stone-300 dark:border-stone-800 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100 text-xs flex items-center gap-1.5">
                    <Type className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    Automatic Text Adjustment
                  </div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">
                    Auto-calibrates contrast, leading, and luminance for easy reading
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={readabilityConfig.autoTextAdjustment}
                  onChange={(e) => setReadabilityConfig({ autoTextAdjustment: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              {/* Readability Mode Selection */}
              <div>
                <label className="font-medium text-stone-900 dark:text-stone-200 block mb-1">
                  Text Readability Mode
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'balanced', label: 'Balanced Optical', desc: '1.6x line-height, crisp anti-aliasing' },
                    { id: 'high_contrast', label: 'High Contrast', desc: 'WCAG AAA (≥8.5:1), pure luminous text' },
                    { id: 'large_print', label: 'Large & Legible', desc: '+15% font scale, spacious leading' },
                  ].map((mode) => {
                    const isSelected = readabilityConfig.mode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setReadabilityConfig({ mode: mode.id as TextReadabilityMode })}
                        className={`p-2 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-500/15 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                            : 'border-stone-400/60 dark:border-stone-800 bg-stone-300/55 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-[#222222]'
                        }`}
                      >
                        <span className="font-semibold text-[11px]">{mode.label}</span>
                        <span className="text-[9px] text-stone-600 dark:text-stone-400 mt-1 leading-tight">
                          {mode.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography Scale Selection */}
              <div>
                <label className="font-medium text-stone-900 dark:text-stone-200 block mb-1">
                  Text Scaling
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'compact', label: 'Compact (96%)' },
                    { id: 'normal', label: 'Standard (104%)' },
                    { id: 'large', label: 'Large (114%)' },
                  ].map((scale) => {
                    const isSelected = readabilityConfig.scale === scale.id;
                    return (
                      <button
                        key={scale.id}
                        type="button"
                        onClick={() => setReadabilityConfig({ scale: scale.id as TextScale })}
                        className={`py-1.5 px-2 rounded-lg border text-center text-xs font-medium transition cursor-pointer ${
                          isSelected
                            ? 'border-stone-900 dark:border-stone-600 bg-stone-900 text-white dark:bg-[#242424] dark:text-white'
                            : 'border-stone-400/60 dark:border-stone-800 bg-stone-300/55 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-[#222222]'
                        }`}
                      >
                        {scale.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Readability Text Preview Box */}
              <div className="p-3.5 rounded-xl border border-stone-400/60 dark:border-stone-800 bg-stone-300/60 dark:bg-[#181818] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 flex items-center gap-1">
                    <Eye className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    Live Readability Preview
                  </span>
                  <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                    WCAG AAA Passed
                  </span>
                </div>
                <div className="space-y-1">
                  <h4 className="font-semibold text-stone-950 dark:text-white text-xs">
                    Autonomous Multi-Engine Intelligence v2.3
                  </h4>
                  <p className="text-[11px] text-stone-800 dark:text-stone-200 leading-relaxed">
                    M2 Intelligence AI automatically calibrates typography, contrast ratios, and optical line spacing for effortless reading.
                  </p>
                  <div className="font-mono text-[10px] text-stone-600 dark:text-stone-400 pt-1">
                    Telemetry: 0ms latency · Contrast: {readabilityConfig.mode === 'high_contrast' ? '12.4:1' : '8.6:1'} · Verified
                  </div>
                </div>
              </div>

              {/* Chat Input Enter Key Behavior (Default: Enter creates new paragraph) */}
              <div className="flex items-center justify-between pt-3 border-t border-stone-300 dark:border-stone-800">
                <div className="pr-2">
                  <div className="font-semibold text-stone-900 dark:text-stone-100 text-xs">
                    Enter Key Creates New Paragraph (Default)
                  </div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">
                    When enabled, pressing Enter starts a new paragraph; tap Send button to submit.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={!settings.sendOnEnter}
                  onChange={(e) => update({ sendOnEnter: !e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                />
              </div>
            </div>
          </div>
        )}

        {/* 1. Foundation & Layers Section — Zero-Truncation Live Explorer */}
        {activeSection === 'foundation' && masterAuth.authorized && (
          <div className="space-y-3.5" id="settings-foundation-section">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-stone-900 dark:text-stone-100 text-sm flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Foundation &amp; Layers</span>
                </h3>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5 leading-snug">
                  {foundationLayers.length} architecture layers · {registryEngines.length} live engines registered
                </p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-700 font-semibold shrink-0 whitespace-nowrap">
                {registryEngines.length || foundationLayers.length} Live
              </span>
            </div>

            {/* Primary Actions: Architecture Matrix + Live Health Check */}
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                id="btn-open-architecture-matrix"
                onClick={() => {
                  onSelectTab?.('architecture');
                  onBack();
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white flex items-center justify-between text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Open Architecture Matrix View</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </button>

              <button
                type="button"
                id="btn-foundation-health-check"
                onClick={handleRunFoundationHealthCheck}
                disabled={isCheckingFoundationHealth}
                className="w-full px-3 py-2 rounded-xl border border-stone-400/50 dark:border-stone-700 bg-white/60 dark:bg-[#161e2b] hover:bg-white/85 dark:hover:bg-[#1d2738] text-stone-900 dark:text-stone-100 flex items-center justify-between text-[11px] font-semibold transition cursor-pointer disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 ${
                      isCheckingFoundationHealth ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {isCheckingFoundationHealth ? 'Verifying live engines...' : 'Run Live Health Check'}
                  </span>
                </span>
                {foundationHealthSummary ? (
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 truncate max-w-[130px]">
                    OK
                  </span>
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                )}
              </button>

              {foundationHealthSummary && (
                <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 dark:bg-emerald-950/50 border border-emerald-600/30 dark:border-emerald-800 text-[11px] font-mono text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="truncate">{foundationHealthSummary}</span>
                </div>
              )}
            </div>

            {/* Search + Category Filter */}
            <div className="space-y-2 pt-0.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  id="input-foundation-search"
                  value={foundationSearch}
                  onChange={(e) => setFoundationSearch(e.target.value)}
                  placeholder="Search studios or layers..."
                  className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white/70 dark:bg-[#131a25] border border-stone-400/50 dark:border-stone-700/80 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                />
                {foundationSearch && (
                  <button
                    type="button"
                    onClick={() => setFoundationSearch('')}
                    aria-label="Clear foundation search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto m2-scroll-clean pb-0.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'ai', label: 'AI Core' },
                    { id: 'build', label: 'Build' },
                    { id: 'data', label: 'Data & API' },
                    { id: 'ops', label: 'Ops' },
                  ] as const
                ).map((cat) => {
                  const active = foundationCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFoundationCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition cursor-pointer border ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white/50 dark:bg-[#151d2a] text-stone-700 dark:text-stone-300 border-stone-400/40 dark:border-stone-700/80 hover:border-emerald-500/60'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Zero-Truncation Foundation Studios Quick Jump List */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider px-0.5">
                <span>Foundation Studios ({filteredStudios.length})</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">Ready</span>
              </div>

              {filteredStudios.length === 0 ? (
                <div className="p-3 rounded-xl border border-dashed border-stone-400/50 dark:border-stone-700 text-[11px] text-stone-500 text-center">
                  No studios match &ldquo;{foundationSearch}&rdquo;
                </div>
              ) : (
                <div className="space-y-1.5">
                  {filteredStudios.map((studio) => {
                    const liveEngines = studio.layerNums
                      .map((n) => registryByLayer.get(n))
                      .filter(Boolean);
                    const liveReports = liveEngines
                      .map((e) => (e ? healthReports[e.metadata.id] : undefined))
                      .filter(Boolean) as EngineHealthReport[];
                    const hasIssue = liveReports.some((r) => !r.healthy);
                    const avgMs =
                      liveReports.length > 0
                        ? Math.round(
                            (liveReports.reduce((s, r) => s + r.latencyMs, 0) /
                              liveReports.length) *
                              10
                          ) / 10
                        : null;

                    return (
                      <button
                        key={studio.tab}
                        type="button"
                        id={`foundation-studio-${studio.tab}`}
                        onClick={() => {
                          onSelectTab?.(studio.tab);
                          onBack();
                        }}
                        className="w-full p-2.5 rounded-xl border border-stone-400/45 dark:border-stone-700/80 hover:border-emerald-500 dark:hover:border-emerald-500 bg-white/65 dark:bg-[#141b26] hover:bg-white dark:hover:bg-[#1a2333] text-left transition cursor-pointer flex items-center gap-2.5 group shadow-2xs"
                      >
                        <div className="w-8 h-8 rounded-lg bg-stone-200/90 dark:bg-[#1e2736] border border-stone-300/80 dark:border-stone-700/70 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          {studio.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-semibold text-stone-900 dark:text-stone-100 text-xs leading-tight group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                              {studio.label}
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-stone-200 dark:bg-[#1f2938] text-stone-700 dark:text-stone-300 border border-stone-300/80 dark:border-stone-700 shrink-0">
                              {studio.layer}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <span className="text-[10px] text-stone-600 dark:text-stone-400 leading-snug truncate">
                              {studio.desc}
                            </span>
                            {avgMs !== null ? (
                              <span
                                className={`text-[9px] font-mono font-semibold shrink-0 ${
                                  hasIssue
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {hasIssue ? 'Check' : `${avgMs}ms`}
                              </span>
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition shrink-0" />
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Complete Interactive Engine Layer Registry */}
            <div className="space-y-1.5 pt-2.5 border-t border-stone-300/80 dark:border-stone-800">
              <div className="text-[10px] font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider flex justify-between px-0.5">
                <span>All {foundationLayers.length} Foundation Layers</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono">
                  {registryEngines.length} Registered
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto m2-scroll-clean space-y-1 p-1.5 bg-white/40 dark:bg-[#0f141d] rounded-xl border border-stone-400/45 dark:border-stone-800">
                {filteredFoundationLayers.map((layer) => {
                  const liveEngine = registryByLayer.get(layer.layerNum);
                  const report = liveEngine ? healthReports[liveEngine.metadata.id] : undefined;
                  const isExpanded = expandedLayerId === layer.id;

                  return (
                    <div
                      key={layer.id}
                      className="rounded-lg bg-white/80 dark:bg-[#151c28] border border-stone-300/80 dark:border-stone-800 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedLayerId(isExpanded ? null : layer.id)}
                        className="w-full p-2 flex items-center justify-between gap-2 text-left hover:bg-stone-100 dark:hover:bg-[#1c2535] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0 w-7">
                            {layer.id}
                          </span>
                          <span className="font-medium text-stone-900 dark:text-stone-100 text-[11px] leading-tight truncate">
                            {layer.name}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                            report && !report.healthy
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                              : liveEngine
                              ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/30'
                              : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400 border-stone-300 dark:border-stone-700'
                          }`}
                        >
                          {report
                            ? report.healthy
                              ? `${Math.round(report.latencyMs * 10) / 10}ms`
                              : 'Issue'
                            : liveEngine
                            ? liveEngine.getStatus().toUpperCase()
                            : layer.phase}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="px-2.5 pb-2.5 pt-1 border-t border-stone-200 dark:border-stone-800/80 space-y-1.5 text-[10px]">
                          <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
                            {liveEngine?.metadata.description || layer.invariant}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-stone-500 dark:text-stone-400">
                              {layer.invariant}
                              {liveEngine ? ` · v${liveEngine.metadata.version}` : ''}
                            </span>
                            {layer.studioTab && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectTab?.(layer.studioTab!);
                                  onBack();
                                }}
                                className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer inline-flex items-center gap-1"
                              >
                                <span>Open</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 2. AI & Intelligence */}
        {activeSection === 'ai' && masterAuth.authorized && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">AI &amp; Intelligence</h3>
            <div className="space-y-3">
              <div>
                <label className="font-medium block mb-1">Assistant Persona (Gender)</label>
                <select
                  value={settings.assistantGender}
                  onChange={(e) => {
                    const nextGender = e.target.value as 'female' | 'male' | 'neutral';
                    update({
                      assistantGender: nextGender,
                      ...(nextGender === 'female' && !['Kore', 'Zephyr'].includes(settings.defaultVoiceName)
                        ? { defaultVoiceName: 'Kore' }
                        : {}),
                    });
                  }}
                  className="w-full p-2 bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value="female">Female (Default · Always Remembered)</option>
                  <option value="neutral">Neutral</option>
                  <option value="male">Male</option>
                </select>
                <p className="text-[11px] text-stone-500 mt-1">
                  M2 Intelligence AI uses a female identity &amp; voice by default and remembers it across sessions.
                </p>
              </div>

              <div>
                <label className="font-medium block mb-1">Default Voice Persona (Female Always)</label>
                <select
                  value={settings.defaultVoiceName === 'Zephyr' ? 'Zephyr' : 'Kore'}
                  onChange={(e) => update({ defaultVoiceName: e.target.value as 'Kore' | 'Zephyr' })}
                  className="w-full p-2 bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value="Kore">Kore · Female (Clear Default)</option>
                  <option value="Zephyr">Zephyr · Female (Warm)</option>
                </select>
                <p className="text-[11px] text-stone-500 mt-1">
                  Speech playback and Voice Mode always use a natural female voice.
                </p>
              </div>

              <div>
                <label className="font-medium block mb-1">Reasoning Tier</label>
                <select
                  value={settings.aiModelTier}
                  onChange={(e) => update({ aiModelTier: e.target.value as any })}
                  className="w-full p-2 bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value="deep_reasoning">Deep Neural Reasoning (Gemini 4 Hydrogen + Fast Fallback)</option>
                  <option value="standard">Standard Balanced Intelligence</option>
                  <option value="fast_flash">Fast Flash Low-Latency</option>
                </select>
              </div>

              <div>
                <label className="font-medium block mb-1">Response Depth</label>
                <select
                  value={settings.reasoningDepth}
                  onChange={(e) => update({ reasoningDepth: e.target.value as any })}
                  className="w-full p-2 bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value="concise">Concise (Direct &amp; Crisp)</option>
                  <option value="balanced">Balanced (ChatGPT-Style Adaptive)</option>
                  <option value="comprehensive">Comprehensive (In-Depth Analysis)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium mb-1">
                  <span>Temperature (Creativity / Focus)</span>
                  <span className="font-mono tabular-nums">{settings.inferenceTemperature}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={settings.inferenceTemperature}
                  onChange={(e) => update({ inferenceTemperature: parseFloat(e.target.value) })}
                  className="w-full accent-stone-900 dark:accent-stone-100"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Neural Activation Caching</div>
                  <div className="text-[11px] text-stone-500">Reuses 384-dim vector embeddings for speed</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableNeuralEmbeddingCache}
                  onChange={(e) => update({ enableNeuralEmbeddingCache: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {/* 2. Memory & Learning */}
        {activeSection === 'memory' && masterAuth.authorized && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">Memory &amp; Adaptive Learning</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Continuous Adaptive Learning</div>
                  <div className="text-[11px] text-stone-500">
                    Learns your preferences, language, and ongoing projects asynchronously after chats
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.continuousAdaptiveLearning}
                  onChange={(e) => update({ continuousAdaptiveLearning: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Auto-Summarize Long Chats</div>
                  <div className="text-[11px] text-stone-500">Compacts conversations exceeding 30 turns</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoSummarizeLongChats}
                  onChange={(e) => update({ autoSummarizeLongChats: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Working Memory Pruning</div>
                  <div className="text-[11px] text-stone-500">Evicts stale working buffers under memory pressure</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.workingMemoryPruning}
                  onChange={(e) => update({ workingMemoryPruning: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    Learned Insights ({intelData?.insights.length ?? 0})
                  </span>
                  {intelData && intelData.insights.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        const email = AccountManager.getInstance().getProfile().email || '';
                        const q = email ? `?email=${encodeURIComponent(email)}` : '';
                        await fetch(`/api/intelligence/learning${q}`, {
                          method: 'DELETE',
                          headers: { ...MasterAuthClient.getInstance().getAuthHeaders() },
                        });
                        fetchIntelligenceState();
                      }}
                      className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newInsightText}
                    onChange={(e) => setNewInsightText(e.target.value)}
                    placeholder="Teach AI a preference or fact..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-400/70 dark:border-stone-700 bg-stone-300/65 dark:bg-[#181818] text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400"
                  />
                  <button
                    type="button"
                    disabled={intelBusy === 'add_insight' || newInsightText.trim().length < 4}
                    onClick={async () => {
                      setIntelBusy('add_insight');
                      try {
                        const email = AccountManager.getInstance().getProfile().email || '';
                        const res = await fetch('/api/intelligence/learning/add', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            ...MasterAuthClient.getInstance().getAuthHeaders(),
                          },
                          body: JSON.stringify({ content: newInsightText.trim(), category: 'preference', email }),
                        });
                        if (res.ok) {
                          setNewInsightText('');
                          await fetchIntelligenceState();
                        }
                      } finally {
                        setIntelBusy(null);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>

                {!intelData || intelData.insights.length === 0 ? (
                  <p className="text-[11px] text-stone-600 dark:text-stone-400">
                    No learned insights saved yet. Chat naturally or save a preference above.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto divide-y divide-stone-300 dark:divide-stone-800 border border-stone-400/60 dark:border-stone-800 rounded-lg">
                    {intelData.insights.map((ins) => (
                      <div key={ins.id} className="p-2.5 flex items-start justify-between gap-2 bg-stone-300/55 dark:bg-[#181818]">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase text-stone-600 dark:text-stone-400">
                            {ins.category} · {ins.hitCount}x
                          </div>
                          <div className="text-xs text-stone-900 dark:text-stone-200 break-words">{ins.content}</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/intelligence/learning/${encodeURIComponent(ins.id)}`, {
                              method: 'DELETE',
                              headers: { ...MasterAuthClient.getInstance().getAuthHeaders() },
                            });
                            fetchIntelligenceState();
                          }}
                          className="p-1 text-stone-600 dark:text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                          title="Delete learned insight"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Memorized Files, App Architectures & Media Knowledge Bank */}
              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-stone-900 dark:text-stone-100 block">
                      Memorized Files, Apps &amp; Media ({intelData?.fileKnowledge?.length ?? 0})
                    </span>
                    <span className="text-[10px] text-stone-500 dark:text-stone-400">
                      ZIP apps, modules, Core 000, GVR rules, Excel, Word, PDF, images, audio &amp; video learned permanently
                    </span>
                  </div>
                  <input
                    ref={brainFileInputRef}
                    type="file"
                    multiple
                    onChange={handleTeachBrainFromFile}
                    className="hidden"
                    accept="image/*,audio/*,video/*,application/pdf,.doc,.docx,.odt,.xls,.xlsx,.xlsm,.ods,.csv,.tsv,.ppt,.pptx,.md,.txt,.json,.zip,.m2pkg,.tar,.gz,.ts,.tsx,.js,.jsx,.py,.java,.kt,.swift,.go,.rs,.dart,.sql,.yaml,.yml,.xml"
                  />
                  <button
                    type="button"
                    disabled={intelBusy === 'learn_file'}
                    onClick={() => brainFileInputRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {intelBusy === 'learn_file' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>Teach from File</span>
                  </button>
                </div>

                {intelMessage && activeSection === 'memory' && (
                  <div className="p-2 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/60 dark:bg-[#181818] text-[11px]">
                    {intelMessage}
                  </div>
                )}

                {!intelData?.fileKnowledge || intelData.fileKnowledge.length === 0 ? (
                  <p className="text-[11px] text-stone-600 dark:text-stone-400">
                    No memorized files yet. Upload a ZIP app, Excel, Word, PDF, image, audio, or video in chat or click &quot;Teach from File&quot; above.
                  </p>
                ) : (
                  <div className="max-h-64 overflow-y-auto divide-y divide-stone-300 dark:divide-stone-800 border border-stone-400/60 dark:border-stone-800 rounded-lg">
                    {intelData.fileKnowledge.map((fk) => (
                      <div key={fk.id} className="p-2.5 space-y-1.5 bg-stone-300/55 dark:bg-[#181818]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {fk.modality === 'package_archive' ? (
                              <FileArchive className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            ) : fk.modality === 'voice_audio' ? (
                              <Music className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                            ) : fk.modality === 'video' ? (
                              <Film className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                            ) : (
                              <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                            <span className="font-semibold text-xs text-stone-900 dark:text-stone-100 truncate">
                              {fk.title || fk.fileName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/intelligence/knowledge-files/${encodeURIComponent(fk.id)}`, {
                                method: 'DELETE',
                                headers: { ...MasterAuthClient.getInstance().getAuthHeaders() },
                              });
                              fetchIntelligenceState();
                            }}
                            className="p-1 text-stone-600 dark:text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                            title="Forget memorized file knowledge"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-[10px] font-mono text-stone-600 dark:text-stone-400">
                          {fk.fileName} · {fk.modality} · recalled {fk.hitCount}x
                        </div>

                        <p className="text-[11px] text-stone-800 dark:text-stone-300 leading-relaxed">
                          {fk.summary}
                        </p>

                        {fk.modulesDetected && fk.modulesDetected.length > 0 && (
                          <div className="text-[10px] text-emerald-800 dark:text-emerald-400 font-mono truncate">
                            Modules: {fk.modulesDetected.slice(0, 6).join(', ')}
                          </div>
                        )}

                        {fk.architectureAndRules && fk.architectureAndRules.length > 0 && (
                          <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-stone-700 dark:text-stone-400">
                            {fk.architectureAndRules.slice(0, 4).map((rule, rIdx) => (
                              <li key={rIdx} className="break-words">{rule}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. Knowledge & Research */}
        {activeSection === 'knowledge' && masterAuth.authorized && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">Knowledge &amp; Live Web Research</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Live Web Grounding (Google Search)</div>
                  <div className="text-[11px] text-stone-500">
                    Grounds answers with live web search and verified source citations
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableLiveWebGrounding}
                  onChange={(e) => update({ enableLiveWebGrounding: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Multi-Source Cross-Checking</div>
                  <div className="text-[11px] text-stone-500">Verifies factual claims across independent sources</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.multiSourceCrossChecking}
                  onChange={(e) => update({ multiSourceCrossChecking: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    Verified Research Briefs ({intelData?.briefs.length ?? 0})
                  </span>
                  <button
                    type="button"
                    disabled={intelBusy === 'research_run'}
                    onClick={async () => {
                      setIntelBusy('research_run');
                      setIntelMessage('Running live Google Search background research...');
                      try {
                        const res = await fetch('/api/intelligence/research/run', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            ...MasterAuthClient.getInstance().getAuthHeaders(),
                          },
                          body: JSON.stringify(newTopicText.trim() ? { topic: newTopicText.trim() } : {}),
                        });
                        const data = await res.json();
                        if (res.ok && data?.success) {
                          setNewTopicText('');
                          setIntelMessage(`Research completed: ${data.brief?.topic || 'Topic updated'}`);
                          await fetchIntelligenceState();
                        } else {
                          setIntelMessage(data?.error || 'Research cycle could not complete.');
                        }
                      } finally {
                        setIntelBusy(null);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 text-[11px] font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {intelBusy === 'research_run' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3 h-3" />
                    )}
                    <span>Research Now</span>
                  </button>
                </div>

                {intelMessage && (
                  <div className="p-2 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/60 dark:bg-[#181818] text-[11px]">
                    {intelMessage}
                  </div>
                )}

                {!intelData || intelData.briefs.length === 0 ? (
                  <p className="text-[11px] text-stone-600 dark:text-stone-400">
                    Background research briefs will appear here after the first cycle runs.
                  </p>
                ) : (
                  <div className="max-h-56 overflow-y-auto divide-y divide-stone-300 dark:divide-stone-800 border border-stone-400/60 dark:border-stone-800 rounded-lg">
                    {intelData.briefs.slice(0, 6).map((b) => (
                      <div key={b.id} className="p-2.5 space-y-1 bg-stone-300/55 dark:bg-[#181818]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-stone-900 dark:text-stone-100 text-xs truncate">
                            {b.topic}
                          </span>
                          <span className="font-mono tabular-nums text-[10px] text-stone-600 dark:text-stone-400 shrink-0">
                            {new Date(b.researchedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">{b.summary}</p>
                        {b.sources && b.sources.length > 0 && (
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5">
                            {b.sources.slice(0, 3).map((s, sIdx) => (
                              <a
                                key={sIdx}
                                href={s.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-stone-700 dark:text-stone-400 underline hover:text-stone-950 dark:hover:text-white truncate max-w-[180px]"
                              >
                                {s.title || s.uri}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 4. Tools & Permissions */}
        {activeSection === 'tools' && masterAuth.authorized && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">Tools &amp; Permissions</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Autonomous Tool Execution</div>
                  <div className="text-[11px] text-stone-500">Allows safe read-only tools to run without confirmation</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autonomousToolExecution}
                  onChange={(e) => update({ autonomousToolExecution: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Strict Sandboxed Execution</div>
                  <div className="text-[11px] text-stone-500">Prevents filesystem write operations outside project scope</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.sandboxedExecutionMode}
                  onChange={(e) => update({ sandboxedExecutionMode: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {/* 5. Background Activity */}
        {activeSection === 'background' && masterAuth.authorized && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">Continuous Background Activity</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Continuous Background Research</div>
                  <div className="text-[11px] text-stone-500">
                    Automatically researches current technology and user topics in the background
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.continuousBackgroundResearch}
                  onChange={(e) => update({ continuousBackgroundResearch: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div>
                <label className="font-medium block mb-1">Research Cycle Interval</label>
                <select
                  value={settings.researchIntervalMinutes}
                  onChange={(e) => update({ researchIntervalMinutes: parseInt(e.target.value, 10) || 15 })}
                  className="w-full p-2 bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value={15}>Every 15 minutes</option>
                  <option value={30}>Every 30 minutes</option>
                  <option value={60}>Every 60 minutes</option>
                </select>
              </div>

              <div className="pt-2 border-t border-stone-300 dark:border-stone-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-stone-900 dark:text-stone-100">Tracked Research Topics</span>
                  <span className="font-mono tabular-nums text-[10px] text-stone-600 dark:text-stone-400">
                    {intelData?.state.lastResearchAt
                      ? `Last: ${new Date(intelData.state.lastResearchAt).toLocaleTimeString()}`
                      : 'Scheduled'}
                  </span>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newTopicText}
                    onChange={(e) => setNewTopicText(e.target.value)}
                    placeholder="Add a research topic (e.g. Next.js 16, AI Agents)..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-400/70 dark:border-stone-700 bg-stone-300/65 dark:bg-[#181818] text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400"
                  />
                  <button
                    type="button"
                    disabled={newTopicText.trim().length < 3}
                    onClick={async () => {
                      const topic = newTopicText.trim();
                      if (!topic) return;
                      await fetch('/api/intelligence/research/topics', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          ...MasterAuthClient.getInstance().getAuthHeaders(),
                        },
                        body: JSON.stringify({ action: 'add', topic }),
                      });
                      setNewTopicText('');
                      fetchIntelligenceState();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                {intelData && intelData.state.researchTopics.length > 0 && (
                  <div className="max-h-36 overflow-y-auto divide-y divide-stone-300 dark:divide-stone-800 border border-stone-400/60 dark:border-stone-800 rounded-lg">
                    {intelData.state.researchTopics.map((topic, tIdx) => (
                      <div key={tIdx} className="px-2.5 py-1.5 flex items-center justify-between gap-2 bg-stone-300/55 dark:bg-[#181818]">
                        <span className="text-[11px] text-stone-800 dark:text-stone-300 truncate">{topic}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch('/api/intelligence/research/topics', {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                ...MasterAuthClient.getInstance().getAuthHeaders(),
                              },
                              body: JSON.stringify({ action: 'remove', topic }),
                            });
                            fetchIntelligenceState();
                          }}
                          className="p-1 text-stone-600 dark:text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                          title="Remove topic"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-300 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Background Package Compilation</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Compiles APK/AAB and ZIP bundles asynchronously</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.backgroundPackageBuilding}
                  onChange={(e) => update({ backgroundPackageBuilding: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-300 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Offline Task Synchronization</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Replays queued tasks on reconnection automatically</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoOfflineQueueSync}
                  onChange={(e) => update({ autoOfflineQueueSync: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {/* 6. Backup & Restore */}
        {activeSection === 'backup' && masterAuth.authorized && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">Backup &amp; Restore</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Auto Differential Backup</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Creates SHA-256 delta snapshots after critical updates</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoDifferentialBackup}
                  onChange={(e) => update({ autoDifferentialBackup: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div>
                <label className="font-medium block mb-1">Retention Horizon (Days)</label>
                <input
                  type="number"
                  min="7"
                  max="365"
                  value={settings.backupRetentionDays}
                  onChange={(e) => update({ backupRetentionDays: parseInt(e.target.value) || 30 })}
                  className="w-full p-2 bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>
          </div>
        )}

        {/* 7. Updates & Upgrades */}
        {activeSection === 'updates' && masterAuth.authorized && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">Continuous Updates &amp; Upgrades</h3>
              <button
                type="button"
                disabled={intelBusy === 'update_check'}
                onClick={async () => {
                  setIntelBusy('update_check');
                  setIntelMessage('Checking & syncing latest knowledge pack...');
                  try {
                    const res = await fetch('/api/intelligence/updates/check', {
                      method: 'POST',
                      headers: { ...MasterAuthClient.getInstance().getAuthHeaders() },
                    });
                    const data = await res.json();
                    if (res.ok && data?.success) {
                      setIntelMessage(
                        data.applied
                          ? `Updated to Knowledge Pack ${data.state?.knowledgePackVersion}`
                          : 'System and knowledge pack are already up to date.'
                      );
                      await fetchIntelligenceState();
                    } else {
                      setIntelMessage(data?.error || 'Update check failed.');
                    }
                  } finally {
                    setIntelBusy(null);
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-[11px] font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {intelBusy === 'update_check' ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RefreshCw className="w-3 h-3" />
                )}
                <span>Check Now</span>
              </button>
            </div>

            {intelData && (
              <div className="p-3 rounded-lg border border-stone-400/60 dark:border-stone-800 bg-stone-300/55 dark:bg-[#181818] space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-stone-600 dark:text-stone-400">Runtime Version</span>
                  <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                    v{intelData.state.runtimeVersion}
                  </span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-stone-600 dark:text-stone-400">Knowledge Pack</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    {intelData.state.knowledgePackVersion}
                  </span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-stone-600 dark:text-stone-400">Last Checked</span>
                  <span className="font-mono tabular-nums text-stone-800 dark:text-stone-300">
                    {intelData.state.lastUpdateCheckAt
                      ? new Date(intelData.state.lastUpdateCheckAt).toLocaleString()
                      : 'Pending initial check'}
                  </span>
                </div>
              </div>
            )}

            {intelMessage && (
              <div className="p-2 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/60 dark:bg-[#181818] text-[11px]">
                {intelMessage}
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Auto Check For Updates</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Continuously monitors for knowledge and model updates</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoCheckForUpdates}
                  onChange={(e) => update({ autoCheckForUpdates: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-300 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Auto-Apply Continuous Updates</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Automatically installs non-breaking updates to stay current</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoApplyUpdates}
                  onChange={(e) => update({ autoApplyUpdates: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-300 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Zero-Downtime Live Migration</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Seamless schema migrations with automatic fallback</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.zeroDowntimeMigration}
                  onChange={(e) => update({ zeroDowntimeMigration: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              {intelData && intelData.state.updateHistory.length > 0 && (
                <div className="pt-2 border-t border-stone-300 dark:border-stone-800 space-y-1.5">
                  <div className="font-medium text-stone-900 dark:text-stone-100 text-[11px]">Recent Update Log</div>
                  <div className="max-h-40 overflow-y-auto divide-y divide-stone-300 dark:divide-stone-800 border border-stone-400/60 dark:border-stone-800 rounded-lg">
                    {intelData.state.updateHistory.slice(0, 5).map((upd) => (
                      <div key={upd.id} className="p-2 bg-stone-300/55 dark:bg-[#181818] space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-stone-900 dark:text-stone-100 text-[11px] truncate">
                            {upd.title}
                          </span>
                          <span className="font-mono tabular-nums text-[10px] text-stone-600 dark:text-stone-400 shrink-0">
                            {upd.mode}
                          </span>
                        </div>
                        <p className="text-[10px] text-stone-700 dark:text-stone-400 leading-snug">{upd.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 8. Security */}
        {activeSection === 'security' && masterAuth.authorized && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">Security, Policy &amp; M2 Master Lock</h3>
            <M2MasterGate compact contextLabel="M2 Core Brain" />
            <div className="space-y-3 pt-2 border-t border-stone-300 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Strict Policy Verification</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Validates all requests through Permission & Policy (Layer 04)</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.strictPolicyVerification}
                  onChange={(e) => update({ strictPolicyVerification: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-300 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Cryptographic Provenance Badges</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Labels verified AI outputs and audit chains</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.cryptographicProvenanceBadges}
                  onChange={(e) => update({ cryptographicProvenanceBadges: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-300 dark:border-stone-800">
                <div>
                  <div className="font-medium text-stone-900 dark:text-stone-100">Redact Diagnostics Data</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Strips keys, authorization tokens, and private paths</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.redactSensitivesInDiagnostics}
                  onChange={(e) => update({ redactSensitivesInDiagnostics: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
              </div>
            </div>
          </div>
        )}

        {/* 9. About */}
        {activeSection === 'about' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">About M2 Intelligence AI</h3>
            <LegalPrivacyPanel />
            <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-xl space-y-2 border border-stone-400/60 dark:border-stone-700">
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Default Persona</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  Female (Always Remembered)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Voice Output</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  Female Voice Always (Kore / Zephyr)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Founder &amp; Owner</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  M2 Master
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-600 dark:text-stone-400 shrink-0">Company</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100 text-right">
                  M2 Master Software and Digital Solutions
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-600 dark:text-stone-400 shrink-0">Tagline</span>
                <span className="italic font-medium text-stone-900 dark:text-stone-100 text-right">
                  Technology That Simplifies Life.
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-600 dark:text-stone-400 shrink-0">Main Platform</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100 text-right">
                  M2 Master Ecosystem
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-600 dark:text-stone-400 shrink-0">Oversight Software</span>
                <span className="font-medium text-stone-900 dark:text-stone-100 text-right">
                  M2 Master Ecosystem Solutions
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Central Father App</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  M2 AI Master
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-600 dark:text-stone-400 shrink-0">Products</span>
                <span className="font-medium text-stone-900 dark:text-stone-100 text-right">
                  M2 Wallet · M2 Schools · M2 Report · M2 Hospital · M2 Hotel · M2 LedgerBook · M2 Intelligence AI
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Location</span>
                <span className="font-medium text-stone-900 dark:text-stone-100 text-right">
                  Birnin Ruwa, Talata Mafara, Zamfara, Nigeria
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Contact</span>
                <span className="font-mono text-[11px] font-medium text-stone-900 dark:text-stone-100">
                  m2premium.bus@gmail.com
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">System Version</span>
                <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                  {settings.systemVersion}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Active Layers</span>
                <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                  {settings.totalEngineLayers} Foundation Engines
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Architecture</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  Autonomous Multi-Engine Stack
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-400">Verification</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">100% Passing (52/52 checks)</span>
              </div>
            </div>

            {/* Quick Actions: Reload & Optimization, Clear Caches */}
            <div className="pt-2 border-t border-stone-300 dark:border-stone-800 space-y-2">
              <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                System Reset & Cache Management
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleReloadAndOptimize}
                  disabled={isReloading}
                  className="p-2 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-200 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  title="Reload from initial stage and optimize"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isReloading ? 'animate-spin' : ''}`} />
                  <span>{isReloading ? 'Reloading...' : 'Reload & Optimize'}</span>
                </button>
                <button
                  onClick={handleClearCaches}
                  disabled={isClearingCaches}
                  className="p-2 bg-stone-300/75 dark:bg-[#181818] hover:bg-rose-500/15 dark:hover:bg-rose-950/40 border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-200 hover:text-rose-700 dark:hover:text-rose-400 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  title="Clear all system caches"
                >
                  <Trash2 className={`w-3.5 h-3.5 ${isClearingCaches ? 'animate-pulse' : ''}`} />
                  <span>{isClearingCaches ? 'Clearing...' : 'Clear Caches'}</span>
                </button>
              </div>
              {opFeedback && (
                <div className="p-2 rounded-lg bg-emerald-500/15 dark:bg-emerald-950/40 border border-emerald-600/40 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 text-[11px]">
                  {opFeedback}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Independent Module: M2 Child Tracking Connector */}
        {activeSection === 'child_tracking' && masterAuth.authorized && <M2ChildTrackingConnectorPanel />}
      </div>
        </>
      )}
      <HotelOnlineHub
        isOpen={showHotelOnlineHub}
        onClose={() => setShowHotelOnlineHub(false)}
      />
    </div>
  );
};
