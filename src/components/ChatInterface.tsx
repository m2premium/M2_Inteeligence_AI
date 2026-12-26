/**
 * M2 Intelligence AI - ChatGPT-Style Conversational & Voice Interface
 */

import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import {
  ArrowUp,
  ArrowDown,
  User,
  Paperclip,
  Mic,
  FileText,
  FileArchive,
  Image as ImageIcon,
  X,
  Square,
  Mail,
  AudioLines,
  Loader2,
  Plus,
  Camera,
  AtSign,
  Gauge,
  ChevronLeft,
  ChevronRight,
  Check,
  Code2,
  Globe,
  BookOpen,
  BarChart3,
  Wrench,
  Music,
  Film,
  FileSpreadsheet,
  StickyNote,
  Search,
  AlertTriangle,
  MessageSquare,
  Hammer,
  Cpu,
  Brain,
  Clock,
  Play,
  Pencil,
  TerminalSquare,
  Bug,
  Layers,
  LayoutTemplate,
  Database,
  ShieldCheck,
  FlaskConical,
  Rocket,
  Menu,
  RefreshCw,
} from 'lucide-react';
import { M2BrandEmblem } from './M2BrandEmblem.js';
const InChatAppBuilder = lazy(() =>
  import('./InChatAppBuilder.js').then((m) => ({ default: m.InChatAppBuilder }))
);
import type { ChatMessage, IChatUIEngine } from '../core/contracts/layers.js';
import type {
  MultimodalAttachment,
  MultimodalProcessingProgress,
  VoiceInputResult,
} from '../core/contracts/multimodal.js';
import {
  AudioVoiceService,
  type ActiveAudioCapture,
  type GeminiVoiceName,
} from '../core/multimodal/AudioVoiceService.js';
import { DocumentProcessor } from '../core/multimodal/DocumentProcessor.js';
import { ImageUnderstandingService } from '../core/multimodal/ImageUnderstandingService.js';
import { PackageArchiveInspector } from '../core/multimodal/PackageArchiveInspector.js';
import {
  ConversationStore,
  DEV_ENVIRONMENT_CONV_ID,
  type SavedConversation,
} from '../core/chat/ConversationStore.js';
import { CmdActionStatusStore } from '../core/chat/CmdActionStatusStore.js';
import { DevEnvironmentBus } from '../core/builder/DevEnvironmentBus.js';
import {
  M2ChatTaskExtractionEngine,
  type StructuredTaskPackage,
} from '../core/builder/M2ChatTaskExtractionEngine.js';
import { UnifiedStudioEngine } from '../core/builder/UnifiedStudioEngine.js';
import { CloudSyncManager } from '../core/sync/CloudSyncManager.js';
import { NavigationDrawer } from './NavigationDrawer.js';
import { MessageRenderer } from './MessageRenderer.js';
const VisualizationViewerModal = lazy(() =>
  import('./VisualizationViewerModal.js').then((m) => ({ default: m.VisualizationViewerModal }))
);
const AccountModal = lazy(() =>
  import('./AccountModal.js').then((m) => ({ default: m.AccountModal }))
);
const VoiceModeOverlay = lazy(() =>
  import('./VoiceModeOverlay.js').then((m) => ({ default: m.VoiceModeOverlay }))
);
const NotesSearchDrawer = lazy(() =>
  import('./NotesSearchDrawer.js').then((m) => ({ default: m.NotesSearchDrawer }))
);
import { NotesSearchStore, MAX_NOTE_CHARS } from '../core/knowledge/NotesSearchStore.js';
import { AccountManager } from '../core/auth/AccountManager.js';
import { SettingsManager } from '../core/settings/SettingsManager.js';
import { isDownloadIntent } from '../utils/chatFileExporter.js';
import type { ActiveTab } from './Header.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

interface ChatInterfaceProps {
  chatEngine: IChatUIEngine;
  activeTab?: ActiveTab;
  onTabChange?: (tab: ActiveTab) => void;
  onOpenNav?: () => void;
  autoSpeak?: boolean;
  isVoiceModeOpen?: boolean;
  onOpenVoiceMode?: () => void;
  onCloseVoiceMode?: () => void;
  externalNotesOpen?: boolean;
  onOpenNotes?: () => void;
  onCloseNotes?: () => void;
  onComposerCompactChange?: (compact: boolean) => void;
}

interface M2PluginOption {
  id: string;
  label: string;
  description: string;
  category: 'core' | 'dev';
  icon: React.ComponentType<{ className?: string }>;
}

const ACTIVE_PLUGINS_STORAGE_KEY = 'm2_active_plugins_v1';

const M2_COMPOSER_PLUGINS: readonly M2PluginOption[] = [
  {
    id: 'web_search',
    label: 'Web Search',
    description: 'Live web & multilingual grounding',
    category: 'core',
    icon: Globe,
  },
  {
    id: 'code_expert',
    label: 'Code Expert',
    description: 'Multi-language coding & debugging',
    category: 'core',
    icon: Code2,
  },
  {
    id: 'knowledge_base',
    label: 'Knowledge Base',
    description: 'Hybrid encyclopedia & memory recall',
    category: 'core',
    icon: BookOpen,
  },
  {
    id: 'agentic_tools',
    label: 'Agentic Tools',
    description: 'Autonomous math, code check, URL & memory tools',
    category: 'core',
    icon: Cpu,
  },
  {
    id: 'reasoning_engine',
    label: 'Reasoning Engine',
    description: 'Deep multi-pass planning & self-critique',
    category: 'core',
    icon: Brain,
  },
  {
    id: 'visualization',
    label: 'Charts & Visuals',
    description: 'Structured tables & chart generation',
    category: 'core',
    icon: BarChart3,
  },
  // Development Environment, Code Creation & Compile Plugins
  {
    id: 'build_compiler',
    label: 'Build & Compiler',
    description: 'TypeScript/esbuild checks, build errors & bundle fixes',
    category: 'dev',
    icon: TerminalSquare,
  },
  {
    id: 'debugger_autofix',
    label: 'Debugger & Auto-Fix',
    description: 'Root-cause stack trace analysis & surgical patches',
    category: 'dev',
    icon: Bug,
  },
  {
    id: 'architect_planner',
    label: 'App Architect',
    description: 'Folder structure, API contracts & state architecture',
    category: 'dev',
    icon: Layers,
  },
  {
    id: 'ui_ux_builder',
    label: 'UI/UX Builder',
    description: 'Mobile-first Tailwind layouts & accessibility',
    category: 'dev',
    icon: LayoutTemplate,
  },
  {
    id: 'api_database',
    label: 'API & Database',
    description: 'REST routes, SQL/Firestore schemas & validation',
    category: 'dev',
    icon: Database,
  },
  {
    id: 'security_audit',
    label: 'Security Auditor',
    description: 'Auth checks, XSS/SQLi guards & secret leak audits',
    category: 'dev',
    icon: ShieldCheck,
  },
  {
    id: 'test_generator',
    label: 'Test Generator',
    description: 'Unit/integration tests, edge cases & CI checks',
    category: 'dev',
    icon: FlaskConical,
  },
  {
    id: 'devops_packager',
    label: 'DevOps & Packager',
    description: 'PWA, APK/TWA, Docker, CI/CD & release setup',
    category: 'dev',
    icon: Rocket,
  },
];

const DEV_PLUGIN_IDS = M2_COMPOSER_PLUGINS.filter((p) => p.category === 'dev').map((p) => p.id);
const VALID_PLUGIN_IDS = new Set(M2_COMPOSER_PLUGINS.map((p) => p.id));

const DEFAULT_ACTIVE_PLUGINS = [
  'web_search',
  'code_expert',
  'knowledge_base',
  'agentic_tools',
  'build_compiler',
  'debugger_autofix',
];

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  chatEngine,
  activeTab = 'chat',
  onTabChange = (_tab: ActiveTab) => {},
  onOpenNav,
  autoSpeak = false,
  isVoiceModeOpen = false,
  onOpenVoiceMode,
  onCloseVoiceMode,
  externalNotesOpen = false,
  onOpenNotes,
  onCloseNotes,
  onComposerCompactChange,
}) => {
  const convStore = ConversationStore.getInstance();

  const [activeConv, setActiveConv] = useState<SavedConversation>(() => convStore.getActiveConversation());
  const [messages, setMessages] = useState<readonly ChatMessage[]>(() => {
    const active = convStore.getActiveConversation();
    if (active.id === DEV_ENVIRONMENT_CONV_ID) {
      const retConv = convStore
        .getAllConversations()
        .find((c) => c.id === convStore.getReturnChatId());
      if (retConv && retConv.messages.length > 0) return retConv.messages;
    }
    if (active.messages && active.messages.length > 0) return active.messages;
    const history = chatEngine?.getConversationHistory();
    if (history && history.length > 0) return history;
    return [];
  });
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [pipelineProgress, setPipelineProgress] = useState<MultimodalProcessingProgress | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [queuedPrompts, setQueuedPrompts] = useState<
    Array<{
      id: string;
      conversationId: string;
      text: string;
      attachments: MultimodalAttachment[];
      createdAt: number;
    }>
  >([]);
  const [isQueuePaused, setIsQueuePaused] = useState(false);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState<'overview' | 'email' | 'guest'>('overview');
  const [userProfile, setUserProfile] = useState(() => AccountManager.getInstance().getProfile());
  const [localVoiceModeOpen, setLocalVoiceModeOpen] = useState(false);
  const voiceOverlayOpen = isVoiceModeOpen || localVoiceModeOpen;

  // Notes & Universal Search drawer state
  const [localNotesOpen, setLocalNotesOpen] = useState(false);
  const notesOpen = externalNotesOpen || localNotesOpen;
  const [notesInitialDraft, setNotesInitialDraft] = useState<string | undefined>(undefined);
  const [notesInitialQuery, setNotesInitialQuery] = useState<string | undefined>(undefined);
  const [pastedNoteInfo, setPastedNoteInfo] = useState<{
    charCount: number;
    exceedsLimit: boolean;
  } | null>(null);
  const [pastedNoteFeedback, setPastedNoteFeedback] = useState<string | null>(null);

  // Embedded In-Chat Full App Development Environment state
  const [isAppBuilderOpen, setIsAppBuilderOpen] = useState(false);
  const [pendingCodeImport, setPendingCodeImport] = useState<{ code: string; language: string } | null>(null);
  const [pendingTaskPackage, setPendingTaskPackage] = useState<StructuredTaskPackage | null>(null);
  const [routerNotice, setRouterNotice] = useState<string | null>(null);

  // Edit user message state
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');

  useEffect(() => {
    const unsub = AccountManager.getInstance().subscribe(setUserProfile);
    return () => unsub();
  }, []);

  // Staged attachments prior to sending & ChatGPT-style "+" popover menu
  const [stagedAttachments, setStagedAttachments] = useState<MultimodalAttachment[]>([]);
  const [isStagingFile, setIsStagingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const [attachMenuView, setAttachMenuView] = useState<'main' | 'plugins'>('main');
  const [thinkHarder, setThinkHarder] = useState(false);
  const [activePlugins, setActivePlugins] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_PLUGINS_STORAGE_KEY);
      if (!raw) return DEFAULT_ACTIVE_PLUGINS;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return DEFAULT_ACTIVE_PLUGINS;
      const cleaned = parsed.filter((id): id is string => typeof id === 'string' && VALID_PLUGIN_IDS.has(id));
      return cleaned.length > 0 ? cleaned : DEFAULT_ACTIVE_PLUGINS;
    } catch {
      return DEFAULT_ACTIVE_PLUGINS;
    }
  });

  // Voice dictation & natural speech playback
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [activeSpeechMsgId, setActiveSpeechMsgId] = useState<string | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<GeminiVoiceName>(() => {
    const v = SettingsManager.getInstance().getSettings().defaultVoiceName;
    return v === 'Zephyr' ? 'Zephyr' : 'Kore';
  });
  const [sendOnEnter, setSendOnEnter] = useState<boolean>(() =>
    SettingsManager.getInstance().getSettings().sendOnEnter
  );

  useEffect(() => {
    return SettingsManager.getInstance().subscribe((s) => {
      setSelectedVoice(s.defaultVoiceName === 'Zephyr' ? 'Zephyr' : 'Kore');
      setSendOnEnter(Boolean(s.sendOnEnter));
    });
  }, []);

  const [selectedInspection, setSelectedInspection] = useState<MultimodalAttachment | null>(null);
  const [zoomModal, setZoomModal] = useState<{
    isOpen: boolean;
    title: string;
    type: 'code' | 'table' | 'json';
    content: string;
  }>({
    isOpen: false,
    title: '',
    type: 'code',
    content: '',
  });

  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [isComposerCompact, setIsComposerCompact] = useState(true);
  const [isRefreshingApp, setIsRefreshingApp] = useState(false);
  const effectiveComposerCompact =
    isComposerCompact &&
    input.trim().length === 0 &&
    stagedAttachments.length === 0 &&
    queuedPrompts.length === 0 &&
    !isRecording &&
    !isTranscribing;

  useEffect(() => {
    onComposerCompactChange?.(effectiveComposerCompact);
  }, [effectiveComposerCompact, onComposerCompactChange]);

  useEffect(() => {
    return () => {
      onComposerCompactChange?.(false);
    };
  }, [onComposerCompactChange]);

  const attachMenuRef = useRef<HTMLDivElement>(null);
  const attachMenuScrollRef = useRef<HTMLDivElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerSurfaceRef = useRef<HTMLFormElement>(null);
  const isAttachMenuOpenRef = useRef(isAttachMenuOpen);
  isAttachMenuOpenRef.current = isAttachMenuOpen;
  const messageStreamRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const restoringScrollRef = useRef(false);
  const isProcessingRef = useRef(false);
  const queuedPromptsRef = useRef<
    Array<{
      id: string;
      conversationId: string;
      text: string;
      attachments: MultimodalAttachment[];
      createdAt: number;
    }>
  >([]);
  const manualCancelRef = useRef(false);
  const isQueuePausedRef = useRef(false);
  const activeConvIdRef = useRef(activeConv.id);
  const activeCaptureRef = useRef<ActiveAudioCapture | null>(null);
  const stopWebSpeechRef = useRef<(() => void) | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAutoSpokenIdRef = useRef<string | null>(null);

  const audioService = useRef(new AudioVoiceService());
  const docProcessor = useRef(new DocumentProcessor());
  const imageService = useRef(new ImageUnderstandingService());
  const packageInspector = useRef(new PackageArchiveInspector());

  // Close attachment popover on outside click (Escape & Back handled centrally by BackNavigationManager)
  useEffect(() => {
    if (!isAttachMenuOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (attachMenuRef.current && target && !attachMenuRef.current.contains(target)) {
        setIsAttachMenuOpen(false);
        setAttachMenuView('main');
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isAttachMenuOpen]);

  // Reset popover internal scroll only when switching menu views or reopening (never on plugin toggle)
  useEffect(() => {
    if (isAttachMenuOpen && attachMenuScrollRef.current) {
      attachMenuScrollRef.current.scrollTop = 0;
    }
  }, [isAttachMenuOpen, attachMenuView]);

  useHistoryOverlay({
    id: 'popover:chat_attach_menu',
    isOpen: isAttachMenuOpen,
    tier: 'popover',
    label: 'Attachment Menu',
    onClose: () => {
      setIsAttachMenuOpen(false);
      setAttachMenuView('main');
    },
  });

  useHistoryOverlay({
    id: 'popover:chat_attach_plugins',
    isOpen: isAttachMenuOpen && attachMenuView === 'plugins',
    tier: 'popover',
    label: 'Plugins Menu',
    onClose: () => setAttachMenuView('main'),
  });

  useHistoryOverlay({
    id: 'popover:chat_inline_edit',
    isOpen: editingMsgId !== null,
    tier: 'popover',
    label: 'Edit Message',
    onClose: () => {
      setEditingMsgId(null);
      setEditingContent('');
    },
    guardCheck: () => {
      const orig = messages.find((m) => m.id === editingMsgId)?.content ?? '';
      if (editingContent.trim() && editingContent !== orig) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard Message Edit?',
          message: 'You have unsaved changes to this message. Discard your edits?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard Edit',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useHistoryOverlay({
    id: 'modal:package_inspection',
    isOpen: Boolean(selectedInspection && selectedInspection.packageInspection),
    tier: 'modal',
    label: 'Package Inspection',
    onClose: () => setSelectedInspection(null),
  });

  // Restore exact message stream scroll position & draft when returning from Development Environment or other modules
  useEffect(() => {
    if (convStore.isDevelopmentEnvironment(activeConv.id)) return;
    const nav = BackNavigationManager.getInstance();
    const saved = nav.getScroll(`chat_stream:${activeConv.id}`);
    const savedDraft = nav.getScreenState<string>('chat_draft', activeConv.id, '');
    if (savedDraft) {
      setInput((prev) => (prev.trim().length === 0 ? savedDraft : prev));
      nav.setScreenState('chat_draft', activeConv.id, '');
    }
    if (saved > 0) {
      isNearBottomRef.current = false;
      restoringScrollRef.current = true;
      let innerFrame = 0;
      const outerFrame = requestAnimationFrame(() => {
        if (messageStreamRef.current) {
          messageStreamRef.current.scrollTop = saved;
        }
        innerFrame = requestAnimationFrame(() => {
          if (messageStreamRef.current) {
            messageStreamRef.current.scrollTop = saved;
          }
          restoringScrollRef.current = false;
          updateScrollState();
        });
      });
      return () => {
        cancelAnimationFrame(outerFrame);
        if (innerFrame) cancelAnimationFrame(innerFrame);
        restoringScrollRef.current = false;
      };
    }
  }, [activeConv.id, activeTab]);

  // Auto-resize textarea smoothly like ChatGPT
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  // Keep processing ref aligned synchronously
  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  // Sanitize any stale streaming flags restored from storage and initialize engine messages
  useEffect(() => {
    const active = convStore.getActiveConversation();
    activeConvIdRef.current = active.id;
    const targetConv =
      active.id === DEV_ENVIRONMENT_CONV_ID
        ? convStore.getAllConversations().find((c) => c.id === convStore.getReturnChatId()) || active
        : active;
    if (targetConv && targetConv.messages && targetConv.messages.length > 0) {
      const sanitized = targetConv.messages.map((m) =>
        m.metadata?.streaming
          ? {
              ...m,
              metadata: {
                ...m.metadata,
                streaming: false,
                interrupted: m.content.trim().length > 0 ? true : m.metadata.interrupted,
                partialPreserved: m.content.trim().length > 0 ? true : m.metadata.partialPreserved,
                errorNotice:
                  m.metadata.errorNotice ||
                  (m.content.trim().length > 0
                    ? 'Previous session ended before finishing. Partial response preserved.'
                    : 'Previous session was interrupted.'),
              },
            }
          : m
      );
      if (typeof (chatEngine as any).loadConversation === 'function') {
        (chatEngine as any).loadConversation(sanitized);
      }
      if (active.id === DEV_ENVIRONMENT_CONV_ID) {
        setMessages(sanitized);
      }
    }
  }, [chatEngine, convStore]);

  // Subscribe to Chat Engine messages with resilient throttled partial-stream snapshot persistence
  useEffect(() => {
    let lastStreamPersistAt = 0;

    const sanitizeForSnapshot = (msgs: readonly ChatMessage[]): ChatMessage[] =>
      msgs.map((m) =>
        m.metadata?.streaming
          ? {
              ...m,
              metadata: {
                ...m.metadata,
                streaming: false,
                interrupted: m.content.trim().length > 0,
                partialPreserved: m.content.trim().length > 0,
                errorNotice:
                  m.content.trim().length > 0
                    ? 'Response was interrupted before finishing. Partial text preserved.'
                    : undefined,
              },
            }
          : m
      );

    const unsubscribe = chatEngine.subscribeToMessages((newMessages) => {
      const seen = new Set<string>();
      const deduplicated: ChatMessage[] = [];
      for (const m of newMessages) {
        if (m && m.id && !seen.has(m.id)) {
          seen.add(m.id);
          deduplicated.push(m);
        }
      }
      setMessages(deduplicated);
      const isStreaming = deduplicated.some((m) => m.metadata?.streaming === true);
      if (!isStreaming) {
        convStore.updateActiveMessages(deduplicated);
      } else {
        const now = Date.now();
        if (now - lastStreamPersistAt >= 1500) {
          lastStreamPersistAt = now;
          convStore.updateActiveMessages(sanitizeForSnapshot(deduplicated));
        }
      }
    });

    const flushOnLeave = () => {
      const latest = chatEngine.getConversationHistory();
      if (latest.length > 0) {
        convStore.updateActiveMessages(sanitizeForSnapshot(latest));
      }
    };
    window.addEventListener('pagehide', flushOnLeave);

    return () => {
      window.removeEventListener('pagehide', flushOnLeave);
      unsubscribe();
    };
  }, [chatEngine, convStore]);

  // Auto-speak completed assistant replies when Auto-Speak is toggled on (outside VoiceModeOverlay)
  useEffect(() => {
    if (!autoSpeak || voiceOverlayOpen) return;
    const latest = messages[messages.length - 1];
    if (
      latest &&
      latest.role === 'assistant' &&
      !latest.metadata?.streaming &&
      !latest.metadata?.isError &&
      latest.content.trim() &&
      lastAutoSpokenIdRef.current !== latest.id
    ) {
      lastAutoSpokenIdRef.current = latest.id;
      setActiveSpeechMsgId(latest.id);
      audioService.current
        .synthesizeSpeech(latest.content, { voiceName: selectedVoice })
        .finally(() => setActiveSpeechMsgId((cur) => (cur === latest.id ? null : cur)));
    }
  }, [messages, autoSpeak, voiceOverlayOpen, selectedVoice]);

  // Sync conversation store subscription (never reload chatEngine mid-turn or inside setMessages updater)
  useEffect(() => {
    const unsub = convStore.subscribe(() => {
      const active = convStore.getActiveConversation();
      const switchedConversation = active.id !== activeConvIdRef.current;
      setActiveConv((prev) =>
        prev.id === active.id &&
        prev.updatedAt === active.updatedAt &&
        prev.title === active.title &&
        prev.messages.length === active.messages.length
          ? prev
          : active
      );

      const engineHistory = chatEngine.getConversationHistory();
      const engineStreaming = engineHistory.some((m) => m.metadata?.streaming === true);
      if ((isProcessingRef.current || engineStreaming) && !switchedConversation) {
        return;
      }

      if (switchedConversation) {
        const previousConvId = activeConvIdRef.current;
        activeConvIdRef.current = active.id;
        const returnId = convStore.getReturnChatId();
        const isSwitchingBetweenReturnAndDev =
          (active.id === DEV_ENVIRONMENT_CONV_ID && previousConvId === returnId) ||
          (previousConvId === DEV_ENVIRONMENT_CONV_ID && active.id === returnId);

        if (isSwitchingBetweenReturnAndDev && (isProcessingRef.current || engineStreaming)) {
          // Preserve the live streaming engine conversation uninterrupted
          return;
        }

        const effectiveMessages =
          active.id === DEV_ENVIRONMENT_CONV_ID
            ? convStore.getAllConversations().find((c) => c.id === returnId)?.messages || []
            : active.messages;

        if (typeof (chatEngine as any).loadConversation === 'function') {
          (chatEngine as any).loadConversation(effectiveMessages);
        }
        setMessages(effectiveMessages);
        return;
      }

      // Only apply external cloud updates if store has additional/newer completed messages and will not drop engine messages
      const engineIds = new Set(engineHistory.map((m) => m.id));
      const storeIds = new Set(active.messages.map((m) => m.id));
      const storeDropsEngineMessage = engineHistory.some(
        (m) => !storeIds.has(m.id) && m.content.trim().length > 0
      );
      if (storeDropsEngineMessage) {
        return;
      }

      const isIdentical =
        engineHistory.length === active.messages.length &&
        engineHistory.every(
          (m, i) =>
            m.id === active.messages[i]?.id &&
            m.content === active.messages[i]?.content &&
            m.role === active.messages[i]?.role &&
            Boolean(m.metadata?.streaming) === Boolean(active.messages[i]?.metadata?.streaming)
        );
      if (isIdentical) {
        return;
      }

      // Ensure we also absorb newly merged messages from another device
      const storeHasExtraOrRicher = active.messages.some((sm) => {
        if (!engineIds.has(sm.id)) return true;
        const em = engineHistory.find((m) => m.id === sm.id);
        return em && sm.content.length > em.content.length;
      });
      if (storeHasExtraOrRicher) {
        if (typeof (chatEngine as any).loadConversation === 'function') {
          (chatEngine as any).loadConversation(active.messages);
        }
        setMessages(active.messages);
      }
    });
    return () => unsub();
  }, [convStore, chatEngine]);

  const updateScrollState = () => {
    const el = messageStreamRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const hasLongChat = el.scrollHeight > el.clientHeight + 120;
    isNearBottomRef.current = distanceFromBottom <= 80;
    if (!restoringScrollRef.current && !convStore.isDevelopmentEnvironment(activeConvIdRef.current)) {
      BackNavigationManager.getInstance().saveScroll(
        `chat_stream:${activeConvIdRef.current}`,
        el.scrollTop
      );
    }
    const nextShow = hasLongChat && distanceFromBottom > 120;
    setShowScrollToBottom((prev) => (prev === nextShow ? prev : nextShow));
  };

  const scrollToBottom = () => {
    restoringScrollRef.current = false;
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (restoringScrollRef.current) {
      return;
    }
    if (isNearBottomRef.current) {
      scrollRef.current?.scrollIntoView({ behavior: 'auto' });
    }
    updateScrollState();
  }, [messages, isProcessing, pipelineProgress]);

  // Voice recording timer
  useEffect(() => {
    if (isRecording) {
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } else if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    return () => {
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
    };
  }, [isRecording]);

  const handleSelectConversation = async (convId: string) => {
    const conv = convStore.selectConversation(convId);
    if (conv) {
      activeConvIdRef.current = conv.id;
      setActiveConv(conv);
      if (typeof (chatEngine as any).loadConversation === 'function') {
        (chatEngine as any).loadConversation(conv.messages);
      }
      setMessages(conv.messages);
    }
  };

  const handleNewChat = async () => {
    audioService.current.stopSpeech();
    setActiveSpeechMsgId(null);
    const created = convStore.createConversation('New Chat');
    activeConvIdRef.current = created.id;
    setActiveConv(created);
    await chatEngine.clearConversation();
    setMessages([]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList: File[] = Array.from(files);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (fileInputRef.current) fileInputRef.current.value = '';

    setIsStagingFile(true);
    setUploadProgress(25);
    let completed = 0;

    const processed = await Promise.all(
      fileList.map(async (file: File, i: number): Promise<MultimodalAttachment | null> => {
        const name = file.name;
        const type = file.type || 'application/octet-stream';
        const lower = name.toLowerCase();

        try {
          const buffer = await file.arrayBuffer();
          let attachment: MultimodalAttachment;

          if (lower.endsWith('.zip') || lower.endsWith('.m2pkg') || lower.endsWith('.tar') || lower.endsWith('.gz')) {
            const inspection = await packageInspector.current.inspectAndHandoffPackage(name, buffer);
            const richDigest = packageInspector.current.buildRichArchitectureDigest(inspection);
            attachment = {
              id: `pkg-${Date.now()}-${i}`,
              name,
              modality: 'package_archive',
              mimeType: type || 'application/zip',
              sizeBytes: file.size,
              extractedText: richDigest,
              packageInspection: inspection,
              securityScan: inspection.securityVerdict,
              provenance: {
                id: `prov-pkg-${Date.now()}-${i}`,
                source: 'user_upload',
                originName: name,
                mimeType: type,
                sha256: `sha256-${buffer.byteLength}`,
                timestamp: Date.now(),
                verifiedByUser: true,
              },
            };
          } else if (type.startsWith('image/') || lower.match(/\.(png|jpe?g|webp|gif|svg|bmp)$/)) {
            attachment = await imageService.current.processImage(name, type || 'image/png', buffer);
          } else if (type.startsWith('video/') || lower.match(/\.(mp4|webm|mov|m4v|mkv|avi)$/)) {
            attachment = await docProcessor.current.processMediaFile(name, type || 'video/mp4', buffer, 'video');
          } else if (type.startsWith('audio/') || lower.match(/\.(mp3|wav|m4a|ogg|flac|aac|opus)$/)) {
            attachment = await docProcessor.current.processMediaFile(name, type || 'audio/mpeg', buffer, 'audio');
          } else {
            attachment = await docProcessor.current.processDocument(name, type || 'text/plain', buffer);
          }

          completed += 1;
          setUploadProgress(30 + Math.round((completed / fileList.length) * 65));
          return attachment;
        } catch (err) {
          console.error('Error processing attachment:', err);
          completed += 1;
          setUploadProgress(30 + Math.round((completed / fileList.length) * 65));
          return null;
        }
      })
    );

    const newAttachments = processed.filter((item): item is MultimodalAttachment => item !== null);
    setUploadProgress(100);
    setTimeout(() => setUploadProgress(null), 220);
    if (newAttachments.length > 0) {
      setStagedAttachments((prev) => [...prev, ...newAttachments]);
    }
    setIsStagingFile(false);
    textareaRef.current?.focus();
  };

  const persistActivePlugins = (next: string[]) => {
    try {
      window.localStorage.setItem(ACTIVE_PLUGINS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleTogglePlugin = (pluginId: string) => {
    setActivePlugins((prev) => {
      const next = prev.includes(pluginId)
        ? prev.filter((id) => id !== pluginId)
        : [...prev, pluginId];
      persistActivePlugins(next);
      return next;
    });
  };

  const handleToggleAllDevPlugins = () => {
    setActivePlugins((prev) => {
      const allDevEnabled = DEV_PLUGIN_IDS.every((id) => prev.includes(id));
      const next = allDevEnabled
        ? prev.filter((id) => !DEV_PLUGIN_IDS.includes(id))
        : Array.from(new Set([...prev, ...DEV_PLUGIN_IDS]));
      persistActivePlugins(next);
      return next;
    });
  };

  const handleRemoveStaged = (id: string) => {
    setStagedAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  // Multilingual Voice Dictation (MediaRecorder -> Gemini Transcribe, with Web Speech fallback)
  const handleToggleVoiceRecord = async () => {
    setVoiceError(null);
    if (isRecording) {
      setIsRecording(false);
      if (activeCaptureRef.current) {
        const cap = activeCaptureRef.current;
        activeCaptureRef.current = null;
        setIsTranscribing(true);
        try {
          const { blob, mimeType } = await cap.stop();
          const res = await audioService.current.transcribeAudio(blob, mimeType, 'auto');
          if (res.transcript) {
            setInput((prev) => (prev.trim() ? `${prev.trim()} ${res.transcript}` : res.transcript));
          } else {
            setVoiceError('No clear speech detected. Please try speaking again.');
          }
        } catch (err) {
          setVoiceError(err instanceof Error ? err.message : 'Could not transcribe audio.');
        } finally {
          setIsTranscribing(false);
        }
      } else if (stopWebSpeechRef.current) {
        stopWebSpeechRef.current();
        stopWebSpeechRef.current = null;
      }
      return;
    }

    try {
      const cap = await audioService.current.startAudioCapture();
      activeCaptureRef.current = cap;
      setIsRecording(true);
    } catch {
      // Fallback to browser SpeechRecognition if MediaRecorder is unavailable
      setIsRecording(true);
      const stop = audioService.current.startSpeechRecognition(
        (result: VoiceInputResult) => {
          if (result.isFinal) {
            setInput((prev) => (prev.trim() ? `${prev.trim()} ${result.transcript}` : result.transcript));
          }
        },
        (err: string) => {
          setVoiceError(err);
          setIsRecording(false);
        }
      );
      stopWebSpeechRef.current = stop;
    }
  };

  // Natural Text-to-Speech Playback (Gemini TTS with clean Stop toggle)
  const handleToggleSpeak = async (msgId: string, text: string) => {
    if (activeSpeechMsgId === msgId) {
      audioService.current.stopSpeech();
      setActiveSpeechMsgId(null);
      return;
    }

    setActiveSpeechMsgId(msgId);
    try {
      await audioService.current.synthesizeSpeech(text, { voiceName: selectedVoice });
    } finally {
      setActiveSpeechMsgId((cur) => (cur === msgId ? null : cur));
    }
  };

  const openNotesWorkspace = (draft?: string, query?: string) => {
    setNotesInitialDraft(draft);
    setNotesInitialQuery(query);
    if (onOpenNotes) {
      onOpenNotes();
    } else {
      setLocalNotesOpen(true);
    }
  };

  const closeNotesWorkspace = () => {
    setLocalNotesOpen(false);
    onCloseNotes?.();
  };

  const handleComposerPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    // Never preventDefault — let Android & desktop clipboard paste cleanly preserve newlines & Unicode
    const pasted = e.clipboardData?.getData('text/plain') || '';
    if (!pasted) return;
    requestAnimationFrame(() => {
      const currentVal = textareaRef.current?.value ?? pasted;
      const lineCount = pasted.split(/\r?\n/).length;
      if (pasted.length >= 160 || lineCount >= 3 || currentVal.length > MAX_NOTE_CHARS) {
        setPastedNoteFeedback(null);
        setPastedNoteInfo({
          charCount: currentVal.length,
          exceedsLimit: currentVal.length > MAX_NOTE_CHARS,
        });
      }
    });
  };

  const handleQuickSavePastedNote = () => {
    const res = NotesSearchStore.getInstance().saveNote({ content: input });
    if (!res.success) {
      setPastedNoteFeedback(res.limitNotice || 'Could not save note.');
      return;
    }
    setPastedNoteFeedback(`Saved "${res.note?.title}" to Notes.`);
    setTimeout(() => setPastedNoteFeedback(null), 4000);
  };

  const sendPrompt = async (promptText: string, attachmentsToSend: MultimodalAttachment[] = []) => {
    if ((!promptText.trim() && attachmentsToSend.length === 0) || isProcessingRef.current) return;

    audioService.current.stopSpeech();
    setActiveSpeechMsgId(null);
    setPastedNoteInfo(null);
    setPastedNoteFeedback(null);
    setRouterNotice(null);
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);

    const textToSend =
      promptText.trim() ||
      (attachmentsToSend.length > 0
        ? 'Analyze the attached file(s) clearly and concisely: summarize what they contain, highlight key data, code, text, or visual details, and point out anything important.'
        : '');

    const projects = UnifiedStudioEngine.getProjects();
    const activeProject = UnifiedStudioEngine.getActiveProject();
    const intentResult =
      attachmentsToSend.length === 0
        ? M2ChatTaskExtractionEngine.classifyConversationIntent(textToSend, {
            projects,
            activeProject,
            hasStagedTask: Boolean(pendingTaskPackage),
          })
        : null;

    // J. PAUSE_OR_RESUME: Pause saves verified checkpoint without executing; Resume restores project checkpoint
    if (intentResult?.intent === 'PAUSE_OR_RESUME' && intentResult.pauseOrResumeAction === 'pause') {
      const targetProjId = intentResult.matchedProjectId || activeProject?.id;
      if (targetProjId) {
        const paused = UnifiedStudioEngine.savePauseCheckpoint(
          targetProjId,
          `Paused via Chat: ${textToSend.slice(0, 80)}`,
          pendingTaskPackage?.taskTitle
        );
        if (paused) {
          setRouterNotice(`Checkpoint saved for ${paused.name} (v${paused.version}).`);
        }
      } else {
        setRouterNotice('Progress context preserved in Chat.');
      }
    } else if (intentResult?.intent === 'PAUSE_OR_RESUME' && intentResult.pauseOrResumeAction === 'resume') {
      const targetProjId = intentResult.matchedProjectId || activeProject?.id || projects[0]?.id;
      if (targetProjId) {
        const resumed = UnifiedStudioEngine.resumeProjectCheckpoint(targetProjId);
        if (resumed.project) {
          setInput('');
          setStagedAttachments([]);
          convStore.setReturnChatId(activeConv.id);
          convStore.selectConversation(DEV_ENVIRONMENT_CONV_ID);
          return;
        }
      }
    }

    // D / E. Record REQUIREMENT or USER_DECISION provenance cleanly without auto-executing
    if (
      intentResult &&
      (intentResult.intent === 'DECISION' || intentResult.intent === 'REQUIREMENT') &&
      intentResult.provenanceToRecord
    ) {
      const targetProjId = intentResult.matchedProjectId || activeProject?.id;
      if (targetProjId) {
        const updatedProj = UnifiedStudioEngine.recordTrackedItem(targetProjId, {
          text: textToSend,
          provenance: intentResult.provenanceToRecord,
          sourceChatId: activeConv.id,
        });
        if (updatedProj) {
          setRouterNotice(
            intentResult.intent === 'DECISION'
              ? `Approved decision recorded in ${updatedProj.name}.`
              : `Requirement saved to ${updatedProj.name}.`
          );
        }
      }
    }

    // K. Direct Project Selection switch
    if (intentResult?.intent === 'PROJECT_SELECTION') {
      setInput('');
      setStagedAttachments([]);
      if (intentResult.matchedProjectId) {
        UnifiedStudioEngine.setActiveProjectId(intentResult.matchedProjectId);
      } else {
        UnifiedStudioEngine.setActiveProjectId(null);
      }
      convStore.setReturnChatId(activeConv.id);
      convStore.selectConversation(DEV_ENVIRONMENT_CONV_ID);
      return;
    }

    // I / L / M. Explicit Send-to-Dev / Execute / Deploy / Finalize Routing -> Structured TaskPackage Transfer
    if (
      intentResult &&
      (intentResult.intent === 'EXECUTION_REQUEST' ||
        intentResult.intent === 'DEPLOYMENT_REQUEST' ||
        intentResult.intent === 'FINALIZATION_REQUEST')
    ) {
      const extracted =
        pendingTaskPackage && intentResult.intent === 'EXECUTION_REQUEST'
          ? pendingTaskPackage
          : M2ChatTaskExtractionEngine.extractTaskPackage({
              messages,
              focusedContent:
                intentResult.intent === 'EXECUTION_REQUEST' &&
                /^(?:execute|run\s+it|send\s+(?:this\s+)?to\s+dev)/i.test(textToSend)
                  ? undefined
                  : textToSend,
              activeProject,
              projects,
            });
      setInput('');
      setStagedAttachments([]);
      setPendingTaskPackage(null);
      routeTaskPackageToDevEnv(extracted);
      return;
    }

    // Track actionable feature/bug/dev tasks quietly as an optional Task Package card (never raw transcript)
    if (
      intentResult &&
      (intentResult.intent === 'FEATURE_REQUEST' ||
        intentResult.intent === 'BUG_FIX' ||
        intentResult.intent === 'DEVELOPMENT_TASK')
    ) {
      const nextPkg = M2ChatTaskExtractionEngine.extractTaskPackage({
        messages: [
          ...messages,
          { id: `tmp-${Date.now()}`, role: 'user', content: textToSend, timestamp: Date.now() },
        ],
        focusedContent: textToSend,
        activeProject,
        projects,
      });
      setPendingTaskPackage(nextPkg);
    } else if (
      intentResult?.intent === 'CASUAL_CONVERSATION' ||
      intentResult?.intent === 'DISCUSSION' ||
      intentResult?.intent === 'PLANNING'
    ) {
      // Never convert casual chat, discussions, or exploratory planning into a task card or CMD
      setPendingTaskPackage(null);
    }

    setInput('');
    setStagedAttachments([]);
    setIsComposerCompact(true);
    textareaRef.current?.blur();
    isProcessingRef.current = true;
    setIsProcessing(true);
    setPipelineProgress(
      attachmentsToSend.length > 0
        ? {
            stage: 'INPUT',
            stageDescription: `Analyzing ${attachmentsToSend.length === 1 ? attachmentsToSend[0].name : `${attachmentsToSend.length} attachments`}...`,
            progressPercent: 40,
            activeComponent: 'MultimodalInterface',
            timestamp: Date.now(),
          }
        : null
    );

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const agenticEnabled =
        activePlugins.includes('agentic_tools') ||
        activePlugins.includes('reasoning_engine') ||
        activePlugins.includes('build_compiler') ||
        activePlugins.includes('debugger_autofix');
      const deepReasoningEnabled = thinkHarder || activePlugins.includes('reasoning_engine');
      await chatEngine.postUserMessage(
        textToSend,
        attachmentsToSend,
        (progress) => setPipelineProgress(progress),
        controller.signal,
        {
          thinkHarder: deepReasoningEnabled,
          enableAgenticTools: agenticEnabled,
          activePlugins,
        }
      );
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      const wasManualCancel = manualCancelRef.current;
      manualCancelRef.current = false;
      isProcessingRef.current = false;
      setIsProcessing(false);
      setPipelineProgress(null);
      setAbortController(null);
      const latestHistory = [...chatEngine.getConversationHistory()];
      if (latestHistory.length > 0) {
        convStore.updateActiveMessages(latestHistory);
        CloudSyncManager.getInstance().flushPendingPush().catch(() => {});
      }

      // Automatically dispatch next queued prompt for the active conversation
      if (!wasManualCancel && !isQueuePausedRef.current) {
        const nextIdx = queuedPromptsRef.current.findIndex(
          (item) => item.conversationId === activeConvIdRef.current
        );
        if (nextIdx !== -1) {
          const nextItem = queuedPromptsRef.current[nextIdx];
          const remaining = queuedPromptsRef.current.filter((_, idx) => idx !== nextIdx);
          queuedPromptsRef.current = remaining;
          setQueuedPrompts(remaining);
          window.setTimeout(() => {
            if (!isProcessingRef.current && !isQueuePausedRef.current) {
              void sendPrompt(nextItem.text, nextItem.attachments);
            }
          }, 80);
        }
      }
    }
  };

  const enqueuePrompt = (rawText: string, attachmentsToQueue: MultimodalAttachment[]) => {
    const item = {
      id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      conversationId: activeConvIdRef.current,
      text: rawText,
      attachments: attachmentsToQueue,
      createdAt: Date.now(),
    };
    const nextQueue = [...queuedPromptsRef.current, item];
    queuedPromptsRef.current = nextQueue;
    setQueuedPrompts(nextQueue);
    setInput('');
    setStagedAttachments([]);
    setPastedNoteInfo(null);
    setPastedNoteFeedback(null);
  };

  const handleRemoveQueuedPrompt = (id: string) => {
    const nextQueue = queuedPromptsRef.current.filter((item) => item.id !== id);
    queuedPromptsRef.current = nextQueue;
    setQueuedPrompts(nextQueue);
    if (nextQueue.length === 0) {
      isQueuePausedRef.current = false;
      setIsQueuePaused(false);
    }
  };

  const handleEditQueuedPrompt = (id: string) => {
    const target = queuedPromptsRef.current.find((item) => item.id === id);
    if (!target) return;
    handleRemoveQueuedPrompt(id);
    setInput(target.text);
    if (target.attachments.length > 0) {
      setStagedAttachments((prev) => [...prev, ...target.attachments]);
    }
    setIsComposerCompact(false);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const handleClearQueue = () => {
    queuedPromptsRef.current = [];
    setQueuedPrompts([]);
    isQueuePausedRef.current = false;
    setIsQueuePaused(false);
  };

  const handleSendQueuedNow = (id: string) => {
    const target = queuedPromptsRef.current.find((item) => item.id === id);
    if (!target) return;
    const remaining = queuedPromptsRef.current.filter((item) => item.id !== id);
    queuedPromptsRef.current = remaining;
    setQueuedPrompts(remaining);
    isQueuePausedRef.current = false;
    setIsQueuePaused(false);

    if (isProcessingRef.current && abortController) {
      manualCancelRef.current = true;
      abortController.abort();
      isProcessingRef.current = false;
      setIsProcessing(false);
      setPipelineProgress(null);
      setAbortController(null);
      window.setTimeout(() => {
        void sendPrompt(target.text, target.attachments);
      }, 60);
    } else {
      void sendPrompt(target.text, target.attachments);
    }
  };

  const handleResumeQueue = () => {
    isQueuePausedRef.current = false;
    setIsQueuePaused(false);
    if (isProcessingRef.current) return;
    const nextIdx = queuedPromptsRef.current.findIndex(
      (item) => item.conversationId === activeConvIdRef.current
    );
    if (nextIdx !== -1) {
      const nextItem = queuedPromptsRef.current[nextIdx];
      const remaining = queuedPromptsRef.current.filter((_, idx) => idx !== nextIdx);
      queuedPromptsRef.current = remaining;
      setQueuedPrompts(remaining);
      void sendPrompt(nextItem.text, nextItem.attachments);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() && stagedAttachments.length === 0) return;

    if (isRecording) {
      await handleToggleVoiceRecord();
    }

    // Gemini-style waiting queue: accept & queue new prompt while a response is running
    if (isProcessingRef.current) {
      enqueuePrompt(input, [...stagedAttachments]);
      return;
    }

    isQueuePausedRef.current = false;
    setIsQueuePaused(false);
    await sendPrompt(input, [...stagedAttachments]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // By default (sendOnEnter === false), pressing Enter inserts a new paragraph/line;
    // messages are sent only when pressing the Send button.
    if (e.key === 'Enter' && sendOnEnter && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCancelProcessing = () => {
    if (abortController) {
      manualCancelRef.current = true;
      if (queuedPromptsRef.current.some((q) => q.conversationId === activeConvIdRef.current)) {
        isQueuePausedRef.current = true;
        setIsQueuePaused(true);
      }
      abortController.abort();
      isProcessingRef.current = false;
      setIsProcessing(false);
      setPipelineProgress(null);
      setAbortController(null);
      const latestHistory = [...chatEngine.getConversationHistory()];
      if (latestHistory.length > 0) {
        convStore.updateActiveMessages(latestHistory);
      }
    }
  };

  const handleRegenerateMessage = async (msg: ChatMessage) => {
    if (isProcessingRef.current) return;
    audioService.current.stopSpeech();
    setActiveSpeechMsgId(null);

    if (typeof chatEngine.regenerateAssistantMessage === 'function') {
      isProcessingRef.current = true;
      setIsProcessing(true);
      const controller = new AbortController();
      setAbortController(controller);
      try {
        await chatEngine.regenerateAssistantMessage(
          msg.id,
          (progress) => setPipelineProgress(progress),
          controller.signal,
          {
            thinkHarder: thinkHarder || activePlugins.includes('reasoning_engine'),
            enableAgenticTools:
              activePlugins.includes('agentic_tools') ||
              activePlugins.includes('reasoning_engine') ||
              activePlugins.includes('build_compiler') ||
              activePlugins.includes('debugger_autofix'),
            activePlugins,
          }
        );
      } catch (err) {
        console.error('Failed to regenerate message:', err);
      } finally {
        isProcessingRef.current = false;
        setIsProcessing(false);
        setPipelineProgress(null);
        setAbortController(null);
        const latestHistory = [...chatEngine.getConversationHistory()];
        if (latestHistory.length > 0) {
          convStore.updateActiveMessages(latestHistory);
          CloudSyncManager.getInstance().flushPendingPush().catch(() => {});
        }
      }
      return;
    }

    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg) {
      await sendPrompt(lastUserMsg.content, [...(lastUserMsg.attachments || [])]);
    }
  };

  const handleSaveEditUserMessage = async (msgId: string) => {
    const trimmed = editingContent.trim();
    if (!trimmed || isProcessingRef.current) return;
    setEditingMsgId(null);
    setEditingContent('');

    if (typeof chatEngine.editUserMessageAndResubmit === 'function') {
      isProcessingRef.current = true;
      setIsProcessing(true);
      const controller = new AbortController();
      setAbortController(controller);
      try {
        await chatEngine.editUserMessageAndResubmit(
          msgId,
          trimmed,
          (progress) => setPipelineProgress(progress),
          controller.signal,
          {
            thinkHarder: thinkHarder || activePlugins.includes('reasoning_engine'),
            enableAgenticTools:
              activePlugins.includes('agentic_tools') ||
              activePlugins.includes('reasoning_engine') ||
              activePlugins.includes('build_compiler') ||
              activePlugins.includes('debugger_autofix'),
            activePlugins,
          }
        );
      } catch (err) {
        console.error('Failed to edit and resubmit message:', err);
      } finally {
        isProcessingRef.current = false;
        setIsProcessing(false);
        setPipelineProgress(null);
        setAbortController(null);
        const latestHistory = [...chatEngine.getConversationHistory()];
        if (latestHistory.length > 0) {
          convStore.updateActiveMessages(latestHistory);
          CloudSyncManager.getInstance().flushPendingPush().catch(() => {});
        }
      }
    }
  };

  const isDevEnvWorkspace = convStore.isDevelopmentEnvironment(activeConv.id);

  const handleOpenDevEnvironment = () => {
    setIsAttachMenuOpen(false);
    const nav = BackNavigationManager.getInstance();
    if (!convStore.isDevelopmentEnvironment(activeConv.id)) {
      if (messageStreamRef.current) {
        nav.saveScroll(`chat_stream:${activeConv.id}`, messageStreamRef.current.scrollTop);
      }
      nav.setScreenState('chat_draft', activeConv.id, input);
      convStore.setReturnChatId(activeConv.id);
    }
    convStore.selectConversation(DEV_ENVIRONMENT_CONV_ID);
  };

  const routeTaskPackageToDevEnv = (
    taskPackage: StructuredTaskPackage,
    sourceMessageId?: string
  ) => {
    setIsAttachMenuOpen(false);
    const nav = BackNavigationManager.getInstance();
    if (!convStore.isDevelopmentEnvironment(activeConv.id)) {
      if (messageStreamRef.current) {
        nav.saveScroll(`chat_stream:${activeConv.id}`, messageStreamRef.current.scrollTop);
      }
      nav.setScreenState('chat_draft', activeConv.id, input);
    }
    const sourceId = convStore.isDevelopmentEnvironment(activeConv.id)
      ? convStore.getReturnChatId()
      : activeConv.id;
    const sourceConv = convStore.getAllConversations().find((c) => c.id === sourceId);
    const sourceTitle = sourceConv?.title || convStore.getReturnChatTitle();
    convStore.setReturnChatId(sourceId);

    // Ensure target project routing respects project isolation & continues the active project seamlessly
    const preservedActive =
      taskPackage.projectResolution === 'new_app_required'
        ? null
        : UnifiedStudioEngine.getActiveProject();
    const resolvedTargetId =
      taskPackage.projectId || (preservedActive ? preservedActive.id : null);

    const routedPackage: StructuredTaskPackage =
      resolvedTargetId && !taskPackage.projectId && preservedActive
        ? {
            ...taskPackage,
            projectId: preservedActive.id,
            projectName: preservedActive.name,
            projectVersion: preservedActive.version,
            projectResolution: 'resolved',
          }
        : taskPackage;

    if (routedPackage.projectResolution !== 'new_app_required' && resolvedTargetId) {
      UnifiedStudioEngine.setActiveProjectId(resolvedTargetId);
      UnifiedStudioEngine.updateProject(resolvedTargetId, (cur) => ({
        ...cur,
        currentTask: {
          taskId: routedPackage.taskId,
          title: routedPackage.taskTitle,
          executionMode: routedPackage.executionMode,
          objective: routedPackage.objective,
          status: 'staged',
          updatedAt: Date.now(),
        },
        pendingWork: Array.from(new Set([routedPackage.taskTitle, ...(cur.pendingWork || [])])).slice(0, 15),
      }));
    } else {
      UnifiedStudioEngine.setActiveProjectId(null);
    }

    const pushed = DevEnvironmentBus.pushTaskPackage({
      sourceChatId: sourceId,
      sourceChatTitle: sourceTitle,
      sourceMessageId,
      taskPackage: routedPackage,
    });
    setRouterNotice(
      pushed.deduplicated
        ? `Continued task "${pushed.task.title}" (${pushed.task.lifecycleStage}).`
        : `Sent "${pushed.task.title}" to Development Environment (${pushed.task.lifecycleStage}).`
    );
    convStore.selectConversation(DEV_ENVIRONMENT_CONV_ID);
  };

  const pushToDevelopmentEnvironment = (payload: {
    title: string;
    content: string;
    language?: string;
    sourceMessageId?: string;
  }) => {
    const langLower = (payload.language || '').toLowerCase();
    const statusKind: 'cmd' | 'code' =
      langLower === 'cmd' || langLower === 'm2cmd' || langLower === 'command' ? 'cmd' : 'code';
    CmdActionStatusStore.markSentToDev(statusKind, payload.content, {
      title: payload.title,
      chatId: activeConv.id,
    });
    const taskPackage = M2ChatTaskExtractionEngine.extractTaskPackage({
      messages,
      focusedContent: payload.content,
      titleHint: payload.title,
      explicitLanguage: payload.language,
      activeProject: UnifiedStudioEngine.getActiveProject(),
      projects: UnifiedStudioEngine.getProjects(),
    });
    routeTaskPackageToDevEnv(taskPackage, payload.sourceMessageId);
  };

  const handleGoBackFromDevEnvironment = () => {
    const nav = BackNavigationManager.getInstance();
    const retId = convStore.getReturnChatId();
    const savedScroll = nav.getScroll(`chat_stream:${retId}`);
    if (savedScroll > 0) {
      isNearBottomRef.current = false;
      restoringScrollRef.current = true;
    }
    const retConv = convStore.selectConversation(retId);
    if (retConv) {
      activeConvIdRef.current = retConv.id;
      setActiveConv(retConv);
      const engineStreaming = chatEngine
        .getConversationHistory()
        .some((m) => m.metadata?.streaming === true);
      if (!isProcessingRef.current && !engineStreaming) {
        if (typeof (chatEngine as any).loadConversation === 'function') {
          (chatEngine as any).loadConversation(retConv.messages);
        }
        setMessages(retConv.messages);
      }
    }
    const savedDraft = nav.getScreenState<string>('chat_draft', retId, '');
    if (savedDraft) {
      setInput(savedDraft);
      nav.setScreenState('chat_draft', retId, '');
    }
  };

  if (isDevEnvWorkspace) {
    return (
      <div className="m2-chat-root flex flex-col flex-1 h-full min-h-0 w-full bg-[#e9edf3] dark:bg-[#141923] overflow-hidden transition-colors relative">
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center gap-2 text-xs text-stone-600 dark:text-stone-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading Dev Environment...</span>
            </div>
          }
        >
          <InChatAppBuilder
            isOpen
            embeddedAsWorkspace
            returnChatTitle={convStore.getReturnChatTitle()}
            onGoBackToChat={handleGoBackFromDevEnvironment}
            onClose={handleGoBackFromDevEnvironment}
            chatMessages={messages}
            isChatProcessing={isProcessing}
            chatPipelineProgress={pipelineProgress?.stageDescription || null}
            onSendChatMessage={(text) => {
              void sendPrompt(text);
            }}
            onStopChat={handleCancelProcessing}
            onRegenerateChatMessage={(msg) => {
              void handleRegenerateMessage(msg);
            }}
            pendingCodeImport={pendingCodeImport}
            onConsumePendingCodeImport={() => setPendingCodeImport(null)}
            onPostSummaryToChat={(summaryText) => {
              handleGoBackFromDevEnvironment();
              setTimeout(() => {
                void sendPrompt(summaryText);
              }, 60);
            }}
          />
        </Suspense>

        {!onOpenNav && (
          <NavigationDrawer
            isOpen={isDrawerOpen}
            onClose={() => setIsDrawerOpen(false)}
            onSelectConversation={handleSelectConversation}
            onNewChat={handleNewChat}
            onOpenNotes={() => openNotesWorkspace(input.trim() ? input : undefined)}
            currentConversationId={activeConv.id}
            activeTab={activeTab}
            onTabChange={onTabChange}
          />
        )}
      </div>
    );
  }

  const hasActiveStream = messages.some(
    (m) => Boolean(m.metadata?.streaming) || Boolean(m.metadata?.isThinking)
  );
  const isSearchingAtmosphere = isProcessing || hasActiveStream;
  const activeResearchLabel =
    pipelineProgress?.stageDescription ||
    (thinkHarder || activePlugins.includes('reasoning_engine')
      ? 'Deep Reasoning Engine researching...'
      : 'Searching & researching...');

  return (
    <div
      data-searching={isSearchingAtmosphere ? 'true' : 'false'}
      className="m2-chat-root flex flex-col flex-1 h-full min-h-0 w-full bg-white dark:bg-[#212121] overflow-hidden transition-colors relative"
    >
      {/* Gemini-Inspired Ambient Color-Shifting Chart Backdrop while Searching / Researching */}
      <div
        aria-hidden="true"
        className={`m2-gemini-search-aura ${isSearchingAtmosphere ? 'm2-gemini-search-aura--active' : ''}`}
      >
        <div className="m2-gemini-aura-lobe m2-gemini-aura-lobe--sapphire" />
        <div className="m2-gemini-aura-lobe m2-gemini-aura-lobe--violet" />
        <div className="m2-gemini-aura-lobe m2-gemini-aura-lobe--aqua-rose" />
      </div>

      {/* Live Full-Screen Perimeter Frame & Dual Sweeping Beams while Waiting for Result */}
      <div
        aria-hidden="true"
        className={`m2-live-wait-frame ${isSearchingAtmosphere ? 'm2-live-wait-frame--active' : ''}`}
      />
      <div
        aria-hidden="true"
        className={`m2-gemini-scan-beam ${isSearchingAtmosphere ? 'm2-gemini-scan-beam--active' : ''}`}
      >
        <div className="m2-gemini-scan-beam-bar" />
      </div>
      <div
        aria-hidden="true"
        className={`m2-gemini-scan-beam m2-gemini-scan-beam--bottom ${
          isSearchingAtmosphere ? 'm2-gemini-scan-beam--active' : ''
        }`}
      >
        <div className="m2-gemini-scan-beam-bar" />
      </div>

      {isSearchingAtmosphere && (
        <span role="status" aria-live="polite" className="sr-only">
          {activeResearchLabel}
        </span>
      )}

      {/* Message Stream Wrapper (anchors bottom-right scroll-to-bottom button cleanly above composer) */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col">
        <div
          ref={messageStreamRef}
          onScroll={updateScrollState}
          className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6"
        >
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8 space-y-7 max-w-2xl mx-auto">
            <div className="space-y-2.5">
              <div className="mx-auto flex items-center justify-center">
                <M2BrandEmblem size="lg" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100 tracking-tight">
                What can I help with?
              </h2>
              <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                Ask anything in Hausa or English, upload images or documents, or tap Voice to talk directly.
              </p>
            </div>

            {/* Direct Click-to-Send Suggestions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
              {[
                {
                  title: 'Explain simply',
                  subtitle: 'How does artificial intelligence work?',
                  prompt: 'Explain how artificial intelligence works in clear, practical terms.',
                },
                {
                  title: 'Write & debug code',
                  subtitle: 'Build a TypeScript React login form',
                  prompt: 'Build a clean TypeScript React login form with validation and error handling.',
                },
                {
                  title: 'Hausa conversation',
                  subtitle: 'Yi bayani a Hausa tare da misalai',
                  prompt: 'Yi min bayani a takaice game da yadda artificial intelligence ke taimaka wa mutane a yau da kullum.',
                },
                {
                  title: 'Plan a project',
                  subtitle: 'Design a clean full-stack architecture',
                  prompt: 'Help me design a scalable full-stack web application architecture from scratch.',
                },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendPrompt(item.prompt)}
                  className="m2-suggestion-card p-3.5 text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#2a2a2a] hover:bg-stone-100 dark:hover:bg-[#323232] transition cursor-pointer"
                >
                  <span className="font-medium block text-stone-900 dark:text-stone-100 text-sm">
                    {item.title}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-stone-400 line-clamp-1 mt-0.5">
                    {item.subtitle}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              id="btn-empty-open-app-builder"
              onClick={handleOpenDevEnvironment}
              className="w-full p-3.5 text-left rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] hover:opacity-95 transition cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="font-bold block text-stone-950 dark:text-white text-sm">
                  Open Development Environment (CMD · JSON · Code → Preview &amp; ZIP)
                </span>
                <span className="text-xs text-stone-700 dark:text-stone-300 block truncate mt-0.5">
                  Push any chat, CMD, JSON, or code to build, preview &amp; return to chat anytime
                </span>
              </div>
              <span className="w-9 h-9 rounded-xl bg-stone-950 dark:bg-white text-white dark:text-stone-950 flex items-center justify-center shrink-0">
                <Hammer className="w-4 h-4" />
              </span>
            </button>

            {/* Subtle Account / Guest Session Link Bar */}
            <div className="m2-guest-session-pill inline-flex flex-wrap items-center justify-center gap-2 text-xs text-stone-700 dark:text-stone-300 bg-stone-200/90 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 px-3.5 py-1.5 rounded-full mx-auto">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
                <span>{userProfile.provider === 'email' ? `Synced as ${userProfile.email}` : 'Free Guest Session'}</span>
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setAccountModalMode('email');
                  setIsAccountModalOpen(true);
                }}
                className="inline-flex items-center gap-1 font-medium text-stone-900 dark:text-stone-100 hover:underline cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{userProfile.provider === 'email' ? 'Manage email sync' : 'Link email to sync chats'}</span>
              </button>
            </div>
          </div>
        )}

        {messages.map((msg, msgIdx) => {
          const isUser = msg.role === 'user';
          const isStreaming = Boolean(msg.metadata?.streaming);
          const isEditing = editingMsgId === msg.id;
          const prevUserMsg =
            !isUser && msgIdx > 0 && messages[msgIdx - 1]?.role === 'user'
              ? messages[msgIdx - 1]
              : undefined;
          const userAskedDownload = Boolean(prevUserMsg && isDownloadIntent(prevUserMsg.content));

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 max-w-3xl mx-auto w-full ${
                isUser ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isUser && (
                <div className="shrink-0 mt-1">
                  <M2BrandEmblem
                    size="sm"
                    animate={isStreaming || Boolean(msg.metadata?.isThinking)}
                  />
                </div>
              )}

              <div
                className={`min-w-0 ${
                  isUser
                    ? isEditing
                      ? 'm2-user-bubble w-full max-w-2xl bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] rounded-2xl p-3.5 border border-[#bfd0e6] dark:border-[#2a384d] text-stone-900 dark:text-stone-100'
                      : 'm2-user-bubble max-w-[85%] sm:max-w-[75%] break-words [overflow-wrap:anywhere] overflow-x-hidden bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] border border-[#bfd0e6] dark:border-[#2a384d] rounded-3xl px-4 py-3 text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'flex-1 min-w-0 max-w-full overflow-x-hidden pt-0.5'
                }`}
              >
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-2">
                    {msg.attachments.map((att, attIdx) => (
                      <div
                        key={`${att.id || 'att'}-${attIdx}`}
                        className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-2 text-xs max-w-xs"
                      >
                        {att.modality === 'image' && (
                          <div className="space-y-1.5">
                            {att.rawBase64 && (
                              <img
                                src={att.rawBase64}
                                alt={att.name}
                                className="max-h-52 rounded-lg object-contain w-full bg-stone-50 dark:bg-stone-950"
                              />
                            )}
                            <div className="flex items-center space-x-1.5 px-1">
                              <ImageIcon className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                              <span className="font-medium truncate text-xs">{att.name}</span>
                            </div>
                          </div>
                        )}

                        {att.modality === 'document' && (
                          <div className="flex items-center space-x-2 p-1">
                            {att.documentMetadata?.documentFormat === 'excel' || att.documentMetadata?.documentFormat === 'csv' ? (
                              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-stone-500 shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <span className="font-medium block truncate text-xs">{att.name}</span>
                              <span className="text-[10px] text-stone-400">
                                {Math.round(att.sizeBytes / 1024)} KB · {att.documentMetadata?.documentFormat?.toUpperCase() || 'DOC'}
                              </span>
                            </div>
                          </div>
                        )}

                        {att.modality === 'voice_audio' && (
                          <div className="flex items-center space-x-2 p-1">
                            <Music className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="font-medium block truncate text-xs">{att.name}</span>
                              <span className="text-[10px] text-stone-400">
                                {Math.round(att.sizeBytes / 1024)} KB · Audio
                              </span>
                            </div>
                          </div>
                        )}

                        {att.modality === 'video' && (
                          <div className="flex items-center space-x-2 p-1">
                            <Film className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="font-medium block truncate text-xs">{att.name}</span>
                              <span className="text-[10px] text-stone-400">
                                {Math.round(att.sizeBytes / 1024)} KB · Video
                              </span>
                            </div>
                          </div>
                        )}

                        {att.modality === 'package_archive' && (
                          <div className="flex items-center space-x-2 p-1">
                            <FileArchive className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="font-medium block truncate text-xs">{att.name}</span>
                              <span className="text-[10px] text-stone-400">
                                {att.packageInspection?.totalFiles || 1} files · {att.packageInspection?.detectedFramework || att.packageInspection?.detectedPlatform || 'App ZIP'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedInspection(att)}
                              className="text-[11px] px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 font-medium cursor-pointer"
                            >
                              Inspect
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {isEditing ? (
                  <div className="space-y-2.5">
                    <textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      rows={3}
                      className="w-full bg-[#eef2f8] dark:bg-[#111722] border border-[#bfd0e6] dark:border-[#2a384d] rounded-xl p-2.5 text-sm font-semibold text-stone-950 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6] resize-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(null);
                          setEditingContent('');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEditUserMessage(msg.id)}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-900 text-white dark:bg-white dark:text-stone-900 hover:opacity-90 cursor-pointer"
                      >
                        Save &amp; Send
                      </button>
                    </div>
                  </div>
                ) : (
                  <MessageRenderer
                    content={msg.content}
                    thinkingContent={msg.metadata?.thinkingContent}
                    sources={msg.metadata?.sources}
                    toolSteps={msg.metadata?.toolSteps}
                    reasoningProfile={msg.metadata?.reasoningProfile}
                    isThinking={msg.metadata?.isThinking}
                    isUser={isUser}
                    isStreaming={isStreaming}
                    isInterrupted={Boolean(msg.metadata?.interrupted)}
                    errorNotice={msg.metadata?.errorNotice}
                    showDownloadLinks={userAskedDownload}
                    downloadTitleHint={prevUserMsg?.content || activeConv.title}
                    onExpandVisualization={(type, content, title) =>
                      setZoomModal({ isOpen: true, type, content, title })
                    }
                    onOpenInAppBuilder={
                      !isUser
                        ? (code, language) => {
                            pushToDevelopmentEnvironment({
                              title: `${language.toUpperCase()} Module`,
                              content: code,
                              language,
                              sourceMessageId: msg.id,
                            });
                          }
                        : undefined
                    }
                    onSendToDevEnv={(content, language, titleHint) => {
                      pushToDevelopmentEnvironment({
                        title: titleHint || activeConv.title,
                        content,
                        language,
                        sourceMessageId: msg.id,
                      });
                    }}
                    onRetry={() => handleRegenerateMessage(msg)}
                    onSpeak={!isUser ? () => handleToggleSpeak(msg.id, msg.content) : undefined}
                    isSpeaking={activeSpeechMsgId === msg.id}
                    onEdit={
                      isUser
                        ? () => {
                            setEditingMsgId(msg.id);
                            setEditingContent(msg.content);
                          }
                        : undefined
                    }
                  />
                )}
              </div>
            </div>
          );
        })}

        {/* Visual waiting pulse before first streamed token arrives (text hidden cleanly) */}
        {isProcessing && !messages.some((m) => m.metadata?.streaming === true) && (
          <div className="flex items-center gap-3 max-w-3xl mx-auto w-full">
            <div className="shrink-0">
              <M2BrandEmblem size="sm" animate />
            </div>
            <div className="flex items-center gap-1.5 py-1" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-sky-500/75 dark:bg-sky-400/80 animate-bounce [animation-delay:-0.24s]" />
              <span className="w-2 h-2 rounded-full bg-indigo-500/75 dark:bg-indigo-400/80 animate-bounce [animation-delay:-0.12s]" />
              <span className="w-2 h-2 rounded-full bg-rose-500/75 dark:bg-rose-400/80 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={scrollRef} />
        </div>

        {/* Small transparent bottom-right jump-to-bottom button for long chats */}
        {showScrollToBottom && (
          <button
            type="button"
            id="btn-scroll-to-bottom"
            onClick={scrollToBottom}
            aria-label="Jump to latest message"
            title="Jump to latest message"
            className="absolute bottom-3 right-3 sm:right-5 z-20 w-8 h-8 rounded-full bg-stone-900/20 dark:bg-white/10 hover:bg-stone-900/35 dark:hover:bg-white/20 backdrop-blur-md border border-stone-500/25 dark:border-white/15 text-stone-800 dark:text-stone-100 flex items-center justify-center shadow-sm transition-all cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Upload Progress Bar */}
      {uploadProgress !== null && (
        <div className="w-full px-2 sm:px-4 md:px-5">
          <div className="w-full bg-stone-200 dark:bg-stone-800 h-1 rounded-full overflow-hidden">
            <div
              className="bg-stone-800 dark:bg-stone-200 h-1 transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Bottom Chat Composer (compacts after send to maximize reading space, expands on tap) */}
      {(() => {
        const showCompactComposer = effectiveComposerCompact;
        const expandComposerAndFocus = () => {
          setIsComposerCompact(false);
          setTimeout(() => textareaRef.current?.focus(), 20);
        };
        return (
      <div
        className={`m2-composer-wrap relative z-10 w-full border-t-[2.5px] border-black transition-all duration-200 bg-white/90 dark:bg-[#212121]/90 backdrop-blur-xs shrink-0 ${
          showCompactComposer
            ? 'px-2 py-1.5'
            : 'px-1.5 sm:px-3 md:px-4 pb-2.5 sm:pb-4 pt-1.5'
        } ${isSearchingAtmosphere ? 'm2-composer-wrap--searching' : ''}`}
      >
        <div className="w-full space-y-2">
          {routerNotice && (
            <div className="flex items-center justify-between gap-2 text-xs bg-[#e8eff8] dark:bg-[#192334] border border-[#bfd0e6] dark:border-[#2e3e57] rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-medium">
              <span className="truncate">{routerNotice}</span>
              <button
                type="button"
                onClick={() => setRouterNotice(null)}
                className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {pendingTaskPackage && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#dfe6f2] dark:bg-[#1a2333] border border-[#7ca2d6] dark:border-[#3c5980] rounded-xl px-3.5 py-2.5 text-stone-950 dark:text-stone-100">
              <div className="min-w-0 flex-1">
                <div className="font-bold truncate">
                  {pendingTaskPackage.taskTitle}
                </div>
                <div className="text-[11px] text-stone-600 dark:text-stone-300 truncate">
                  {pendingTaskPackage.projectName} · {pendingTaskPackage.executionMode.replace(/_/g, ' ')}
                  {pendingTaskPackage.existingImplementation.reuseExisting ? ' · Reuse existing' : ''}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  id="btn-send-extracted-task"
                  onClick={() => {
                    const pkg = pendingTaskPackage;
                    setPendingTaskPackage(null);
                    routeTaskPackageToDevEnv(pkg);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 font-semibold hover:opacity-90 cursor-pointer"
                >
                  Send to Dev Env
                </button>
                <button
                  type="button"
                  onClick={() => setPendingTaskPackage(null)}
                  className="p-1 rounded-lg hover:bg-stone-300/60 dark:hover:bg-stone-700/60 cursor-pointer"
                  aria-label="Dismiss task card"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {voiceError && (
            <div className="flex items-center justify-between text-xs text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                className="p-0.5 hover:opacity-75 cursor-pointer"
                aria-label="Dismiss voice error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Pasted Long Note Quick Actions (Search, Open in Notes, Save — zero silent truncation) */}
          {(pastedNoteInfo || pastedNoteFeedback) && input.trim().length > 0 && (
            <div className="m2-skin-card flex flex-wrap items-center justify-between gap-2 text-xs bg-stone-200/90 dark:bg-[#191919] border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-stone-800 dark:text-stone-200">
              <div className="flex items-center gap-2 min-w-0">
                {pastedNoteInfo?.exceedsLimit ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                ) : (
                  <StickyNote className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400 shrink-0" />
                )}
                <span className="truncate">
                  {pastedNoteFeedback
                    ? pastedNoteFeedback
                    : pastedNoteInfo?.exceedsLimit
                    ? `Pasted note (${input.length.toLocaleString()} chars) exceeds the ${MAX_NOTE_CHARS.toLocaleString()}-char Notes limit — preserved in composer.`
                    : `Pasted note (${input.length.toLocaleString()} chars)`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  id="btn-pasted-search-note"
                  onClick={() => openNotesWorkspace(input, input.slice(0, 120))}
                  className="px-2 py-1 rounded-lg bg-stone-300/80 dark:bg-[#262626] hover:bg-stone-400/50 dark:hover:bg-[#323232] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Search className="w-3 h-3" />
                  <span>Search Note</span>
                </button>
                <button
                  type="button"
                  id="btn-pasted-open-notes"
                  onClick={() => openNotesWorkspace(input)}
                  className="px-2 py-1 rounded-lg bg-stone-300/80 dark:bg-[#262626] hover:bg-stone-400/50 dark:hover:bg-[#323232] font-medium cursor-pointer"
                >
                  Edit in Notes
                </button>
                {!pastedNoteInfo?.exceedsLimit && (
                  <button
                    type="button"
                    id="btn-pasted-save-note"
                    onClick={handleQuickSavePastedNote}
                    className="px-2 py-1 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer hover:opacity-90"
                  >
                    Save
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPastedNoteInfo(null);
                    setPastedNoteFeedback(null);
                  }}
                  aria-label="Dismiss pasted note bar"
                  className="p-0.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Waiting Queue (Gemini-style follow-up prompts waiting for active reply to finish) */}
          {(() => {
            const convQueue = queuedPrompts.filter((q) => q.conversationId === activeConv.id);
            if (convQueue.length === 0) return null;
            return (
              <div
                id="chat-waiting-queue"
                aria-label="Waiting queue"
                className="m2-skin-card rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white/85 dark:bg-[#141a24] px-3 py-2 space-y-1.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 font-semibold text-stone-800 dark:text-stone-200">
                    <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span>
                      Waiting queue ({convQueue.length})
                      {isQueuePaused && !isProcessing ? ' · Paused' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isQueuePaused && !isProcessing && (
                      <button
                        type="button"
                        onClick={handleResumeQueue}
                        className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Resume</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearQueue}
                      className="text-stone-500 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400 font-medium cursor-pointer transition"
                    >
                      Clear all
                    </button>
                  </div>
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto m2-scroll-clean">
                  {convQueue.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#eef3fa] dark:bg-[#1b2433] border border-[#d6e1f0] dark:border-[#2a384d] px-2.5 py-1.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-mono font-bold text-sky-700 dark:text-sky-300 shrink-0">
                          #{idx + 1}
                        </span>
                        <span className="truncate text-stone-900 dark:text-stone-100">
                          {item.text.trim() || `${item.attachments.length} attachment(s)`}
                        </span>
                        {item.text.trim() && item.attachments.length > 0 && (
                          <span className="text-[10px] text-stone-500 dark:text-stone-400 shrink-0">
                            +{item.attachments.length} file
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditQueuedPrompt(item.id)}
                          title="Edit in message box"
                          aria-label="Edit queued prompt"
                          className="p-1 rounded hover:bg-stone-200 dark:hover:bg-[#2a384d] text-stone-600 dark:text-stone-300 cursor-pointer transition"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendQueuedNow(item.id)}
                          title="Send now (stops current reply)"
                          aria-label="Send queued prompt now"
                          className="p-1 rounded hover:bg-sky-100 dark:hover:bg-sky-900/40 text-sky-700 dark:text-sky-300 cursor-pointer transition"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveQueuedPrompt(item.id)}
                          title="Remove from queue"
                          aria-label="Remove queued prompt"
                          className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/40 text-stone-500 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400 cursor-pointer transition"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Staged Attachments Preview */}
          {stagedAttachments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-1">
              {stagedAttachments.map((att, attIdx) => (
                <div
                  key={`${att.id || 'staged'}-${attIdx}`}
                  className="m2-skin-card inline-flex items-center space-x-2 bg-stone-200/90 dark:bg-[#191919] border border-stone-300 dark:border-stone-700 px-2.5 py-1.5 rounded-xl text-xs text-stone-900 dark:text-stone-100"
                >
                  {att.modality === 'image' && att.rawBase64 ? (
                    <img
                      src={att.rawBase64}
                      alt={att.name}
                      className="w-6 h-6 rounded-md object-cover border border-stone-300 dark:border-stone-700 shrink-0"
                    />
                  ) : att.modality === 'image' ? (
                    <ImageIcon className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  ) : att.modality === 'voice_audio' ? (
                    <Music className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                  ) : att.modality === 'video' ? (
                    <Film className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  ) : att.documentMetadata?.documentFormat === 'excel' || att.documentMetadata?.documentFormat === 'csv' ? (
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : att.documentMetadata?.documentFormat === 'code' ? (
                    <Code2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : att.modality === 'document' ? (
                    <FileText className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  ) : (
                    <FileArchive className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  )}
                  <span className="font-medium truncate max-w-[150px]">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveStaged(att.id)}
                    className="text-stone-500 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400 transition-colors cursor-pointer ml-0.5"
                    aria-label={`Remove ${att.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className={`relative ${showCompactComposer ? 'flex items-center justify-center gap-2 sm:gap-2.5' : ''}`}>
            {showCompactComposer && onOpenNav && (
              <button
                type="button"
                id="btn-compact-open-nav"
                onClick={onOpenNav}
                aria-label="Open navigation bar"
                title="Open navigation bar"
                className="m2-skin-card relative z-10 w-10 h-10 rounded-full border border-[#bfd0e6] dark:border-[#2a384d] bg-[#e8edf5]/95 dark:bg-[#1b2434] hover:bg-[#dce5f2] dark:hover:bg-[#253147] text-stone-800 dark:text-stone-100 shadow-sm inline-flex items-center justify-center shrink-0 cursor-pointer transition active:scale-95"
              >
                <Menu className="w-4 h-4 shrink-0" />
              </button>
            )}

            <div
              aria-hidden="true"
              className={`m2-composer-color-shadow ${
                showCompactComposer && !isSearchingAtmosphere ? 'hidden' : ''
              } ${isSearchingAtmosphere ? 'm2-composer-color-shadow--active' : ''}`}
            />
            <form
              ref={composerSurfaceRef}
              onSubmit={handleSend}
              data-composer-mode={showCompactComposer ? 'compact' : 'expanded'}
              className={`m2-composer-surface relative z-10 border border-[#bfd0e6] dark:border-[#2a384d] bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] focus-within:border-[#7ca2d6] dark:focus-within:border-[#4b6b94] transition-all duration-200 ${
                showCompactComposer
                  ? 'flex-1 min-w-0 max-w-[300px] sm:max-w-[360px] rounded-full px-2 py-1.5 shadow-sm'
                  : 'w-full rounded-2xl sm:rounded-3xl px-3 py-2'
              } ${isSearchingAtmosphere ? 'm2-composer-searching' : ''}`}
            >
            {/* Camera, Photos, and Broad File + Multi-Language Source Code Inputs */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
              id="camera-upload-input"
            />
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
              id="photo-upload-input"
            />
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload-input"
              accept="image/*,audio/*,video/*,application/pdf,.doc,.docx,.odt,.xls,.xlsx,.xlsm,.ods,.csv,.tsv,.ppt,.pptx,.md,.txt,.json,.zip,.m2pkg,.tar,.gz,.ts,.tsx,.js,.jsx,.mjs,.cjs,.py,.java,.kt,.kts,.swift,.c,.cpp,.cc,.h,.hpp,.cs,.go,.rs,.rb,.php,.html,.htm,.css,.scss,.sql,.sh,.bash,.dart,.sol,.yaml,.yml,.toml,.xml"
            />

            {/* Active Chat Name inside Typing Box */}
            <div
              onClick={expandComposerAndFocus}
              className={`${
                showCompactComposer ? 'hidden' : 'flex'
              } items-center gap-1.5 px-2 pt-0.5 pb-1 mb-0.5 border-b border-[#c2d1e5]/80 dark:border-[#2a384d]/80 min-w-0 select-none cursor-text text-xs font-extrabold tracking-tight text-stone-950 dark:text-white leading-tight`}
              title={`Active chat: ${activeConv.title}`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-sky-700 dark:text-sky-400" />
              <span id="composer-active-chat-title" className="truncate">
                {activeConv.title}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="input-chat-prompt"
              rows={1}
              value={input}
              onFocus={() => {
                if (isComposerCompact) setIsComposerCompact(false);
              }}
              onBlur={(e) => {
                const related = e.relatedTarget as Node | null;
                if (related && composerSurfaceRef.current?.contains(related)) return;
                window.setTimeout(() => {
                  if (
                    !isAttachMenuOpenRef.current &&
                    document.activeElement !== textareaRef.current &&
                    !composerSurfaceRef.current?.contains(document.activeElement)
                  ) {
                    setIsComposerCompact(true);
                  }
                }, 120);
              }}
              onChange={(e) => {
                const val = e.target.value;
                setInput(val);
                if (val.length > 0 && isComposerCompact) {
                  setIsComposerCompact(false);
                }
                if (!val.trim()) {
                  setPastedNoteInfo(null);
                  setPastedNoteFeedback(null);
                } else if (pastedNoteInfo) {
                  setPastedNoteInfo({
                    charCount: val.length,
                    exceedsLimit: val.length > MAX_NOTE_CHARS,
                  });
                }
              }}
              onPaste={handleComposerPaste}
              onKeyDown={handleKeyDown}
              placeholder={
                isRecording
                  ? `Listening (${recordSeconds}s)... Tap mic to finish`
                  : isTranscribing
                  ? 'Transcribing speech...'
                  : 'Message M2 Intelligence AI...'
              }
              disabled={isTranscribing}
              className={`${
                showCompactComposer ? 'hidden' : 'block'
              } w-full bg-transparent px-2 py-1.5 text-[15px] font-semibold text-stone-950 dark:text-white placeholder:font-extrabold placeholder:tracking-tight placeholder:text-stone-950/85 dark:placeholder:text-white/85 focus:outline-hidden resize-none max-h-[180px] leading-relaxed select-text`}
            />

            <div className={`flex items-center justify-between ${showCompactComposer ? 'gap-2 pt-0' : 'pt-1'}`}>
              <div ref={attachMenuRef} className="relative flex items-center gap-1.5 min-w-0">
                {/* ChatGPT-Style "+" Attachment & Tools Menu Button */}
                <button
                  type="button"
                  id="btn-composer-plus"
                  onClick={() => {
                    setIsAttachMenuOpen((prev) => {
                      const next = !prev;
                      if (next) setAttachMenuView('main');
                      return next;
                    });
                  }}
                  disabled={isStagingFile}
                  className={`w-9 h-9 rounded-full transition cursor-pointer inline-flex items-center justify-center shrink-0 border ${
                    isAttachMenuOpen
                      ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-200 dark:text-stone-950 dark:border-stone-200'
                      : 'bg-[#e8edf5]/90 dark:bg-[#1e2634] text-stone-800 dark:text-stone-200 border-[#bac9de] dark:border-[#2f3d52] hover:bg-[#dce5f2] dark:hover:bg-[#263142]'
                  } disabled:opacity-50`}
                  title="Attach files, plugins, or reasoning mode"
                  aria-label="Open attachment and tools menu"
                  aria-expanded={isAttachMenuOpen}
                >
                  <Plus
                    className={`w-4 h-4 transition-transform duration-150 ${
                      isAttachMenuOpen ? 'rotate-45' : ''
                    }`}
                  />
                </button>

                {/* Embedded Development Environment Trigger (hidden while composer is compacted) */}
                {!showCompactComposer && (
                <button
                  type="button"
                  id="btn-composer-app-builder"
                  onClick={handleOpenDevEnvironment}
                  className="h-9 px-2.5 rounded-full bg-[#e8edf5]/90 dark:bg-[#1e2634] text-stone-900 dark:text-stone-100 border border-[#bac9de] dark:border-[#2f3d52] hover:bg-[#dce5f2] dark:hover:bg-[#263142] transition cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold shrink-0 whitespace-nowrap"
                  title="Open Development Environment (Push chat, CMD, JSON, Code & Preview)"
                >
                  <Hammer className="w-3.5 h-3.5 shrink-0" />
                  <span>Dev Env</span>
                </button>
                )}

                {/* Active Think Harder Pill */}
                {!showCompactComposer && thinkHarder && (
                  <button
                    type="button"
                    onClick={() => setThinkHarder(false)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-900 text-white dark:bg-[#262626] dark:text-stone-100 border border-stone-700/70 hover:opacity-90 transition cursor-pointer shrink-0"
                    title="Think harder mode active — tap to turn off"
                  >
                    <Gauge className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Think harder</span>
                    <X className="w-3 h-3 opacity-75" />
                  </button>
                )}

                {/* ChatGPT-Style Floating Vertical Popover Menu (scrollable, viewport-capped, solid surface) */}
                {isAttachMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Attachment and capability options"
                    className="m2-attach-popover absolute bottom-full left-0 mb-3 w-[min(16.5rem,calc(100vw-2rem))] max-h-[min(56dvh,calc(100dvh-200px),410px)] flex flex-col overflow-hidden rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161b24] shadow-2xl p-1.5 z-50 text-stone-900 dark:text-stone-100"
                  >
                    {attachMenuView === 'main' ? (
                      <div
                        ref={attachMenuScrollRef}
                        className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y m2-scroll-clean space-y-0.5 pr-0.5"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsAttachMenuOpen(false);
                            cameraInputRef.current?.click();
                          }}
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-200/80 dark:hover:bg-[#242c3b] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-200 dark:bg-[#252e3f] flex items-center justify-center shrink-0">
                            <Camera className="w-4 h-4 text-stone-800 dark:text-stone-100" />
                          </span>
                          <span className="text-[14px] font-medium">Camera</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsAttachMenuOpen(false);
                            photoInputRef.current?.click();
                          }}
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-200/80 dark:hover:bg-[#242c3b] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-200 dark:bg-[#252e3f] flex items-center justify-center shrink-0">
                            <ImageIcon className="w-4 h-4 text-stone-800 dark:text-stone-100" />
                          </span>
                          <span className="text-[14px] font-medium">Photos</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsAttachMenuOpen(false);
                            fileInputRef.current?.click();
                          }}
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-200/80 dark:hover:bg-[#242c3b] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-200 dark:bg-[#252e3f] flex items-center justify-center shrink-0">
                            <Paperclip className="w-4 h-4 text-stone-800 dark:text-stone-100" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="text-[14px] font-medium block">Files</span>
                            <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                              ZIP apps, Excel, Word, PDF, Audio, Video
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => setAttachMenuView('plugins')}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-stone-200/80 dark:hover:bg-[#242c3b] transition cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-stone-200 dark:bg-[#252e3f] flex items-center justify-center shrink-0">
                              <AtSign className="w-4 h-4 text-stone-800 dark:text-stone-100" />
                            </span>
                            <span className="text-[14px] font-medium">Plugins</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-stone-200 dark:bg-[#2b3548] text-stone-700 dark:text-stone-200">
                              {activePlugins.length}
                            </span>
                            <ChevronRight className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                          </div>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setThinkHarder((prev) => !prev);
                            setIsAttachMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition cursor-pointer text-left ${
                            thinkHarder
                              ? 'bg-stone-200/90 dark:bg-[#242c3b]'
                              : 'hover:bg-stone-200/80 dark:hover:bg-[#242c3b]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-stone-200 dark:bg-[#252e3f] flex items-center justify-center shrink-0">
                              <Gauge
                                className={`w-4 h-4 ${
                                  thinkHarder
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-stone-800 dark:text-stone-100'
                                }`}
                              />
                            </span>
                            <span className="text-[14px] font-medium">Think harder</span>
                          </div>
                          {thinkHarder && (
                            <span className="w-5 h-5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          id="btn-composer-notes-search"
                          onClick={() => {
                            setIsAttachMenuOpen(false);
                            openNotesWorkspace(input.trim() ? input : undefined);
                          }}
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-200/80 dark:hover:bg-[#242c3b] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-200 dark:bg-[#252e3f] flex items-center justify-center shrink-0">
                            <StickyNote className="w-4 h-4 text-stone-800 dark:text-stone-100" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="text-[14px] font-medium block">Notes &amp; Search</span>
                            <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                              Paste long notes, search &amp; send to AI
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          id="btn-menu-push-chat-dev-env"
                          onClick={() => {
                            if (messages.length > 0) {
                              pushToDevelopmentEnvironment({
                                title: activeConv.title,
                                content: '',
                                language: 'markdown',
                              });
                            } else {
                              handleOpenDevEnvironment();
                            }
                          }}
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-200/80 dark:hover:bg-[#242c3b] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                            <Hammer className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="text-[14px] font-medium block">Push Chat to Dev Env</span>
                            <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                              {messages.length > 0
                                ? 'Send this conversation to develop & preview'
                                : 'Open dev workspace & preview'}
                            </span>
                          </div>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col flex-1 min-h-0">
                        <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-stone-200 dark:border-stone-800">
                          <button
                            type="button"
                            onClick={() => setAttachMenuView('main')}
                            className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl hover:bg-stone-200/70 dark:hover:bg-[#242c3b] text-xs font-semibold text-stone-700 dark:text-stone-200 cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4 shrink-0" />
                            <span>Plugins</span>
                          </button>
                          <span className="px-2 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                            {activePlugins.length} active
                          </span>
                        </div>

                        <div
                          ref={attachMenuScrollRef}
                          className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y m2-scroll-clean py-1 space-y-1.5 pr-0.5"
                        >
                          {(['dev', 'core'] as const).map((groupKey) => {
                            const items = M2_COMPOSER_PLUGINS.filter((p) => p.category === groupKey);
                            const allDevEnabled =
                              groupKey === 'dev' &&
                              DEV_PLUGIN_IDS.every((id) => activePlugins.includes(id));
                            return (
                              <div key={groupKey} className="space-y-0.5">
                                <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-0.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                                    {groupKey === 'dev' ? 'Dev, Code & Compile' : 'Core Intelligence'}
                                  </span>
                                  {groupKey === 'dev' && (
                                    <button
                                      type="button"
                                      id="btn-toggle-all-dev-plugins"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleToggleAllDevPlugins();
                                      }}
                                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
                                        allDevEnabled
                                          ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                                          : 'bg-sky-600/15 text-sky-700 dark:text-sky-300 hover:bg-sky-600/25'
                                      }`}
                                    >
                                      {allDevEnabled ? 'All On' : 'Enable All'}
                                    </button>
                                  )}
                                </div>
                                {items.map((plugin) => {
                                  const Icon = plugin.icon;
                                  const isEnabled = activePlugins.includes(plugin.id);
                                  return (
                                    <button
                                      key={plugin.id}
                                      type="button"
                                      id={`btn-plugin-${plugin.id}`}
                                      aria-pressed={isEnabled}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleTogglePlugin(plugin.id);
                                      }}
                                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition cursor-pointer text-left ${
                                        isEnabled
                                          ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                                          : 'hover:bg-stone-200/80 dark:hover:bg-[#242c3b]'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <span className="w-7 h-7 rounded-full bg-stone-200 dark:bg-[#252e3f] flex items-center justify-center shrink-0">
                                          <Icon className="w-3.5 h-3.5 text-stone-800 dark:text-stone-100" />
                                        </span>
                                        <div className="min-w-0">
                                          <span className="text-[13px] font-medium block truncate">
                                            {plugin.label}
                                          </span>
                                          <span className="text-[10px] text-stone-500 dark:text-stone-400 block truncate">
                                            {plugin.description}
                                          </span>
                                        </div>
                                      </div>
                                      <span
                                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition ${
                                          isEnabled
                                            ? 'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500 text-white'
                                            : 'border-stone-400 dark:border-stone-600'
                                        }`}
                                      >
                                        {isEnabled && <Check className="w-3 h-3" />}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>

                        <div className="shrink-0 border-t border-stone-200 dark:border-stone-800 pt-1">
                          <button
                            type="button"
                            onClick={() => setAttachMenuView('main')}
                            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-200/70 dark:bg-[#242c3b] hover:bg-stone-300/80 dark:hover:bg-[#2d3749] text-xs font-semibold text-stone-800 dark:text-stone-100 cursor-pointer transition"
                          >
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Done ({activePlugins.length})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsAttachMenuOpen(false);
                              onTabChange('tool');
                            }}
                            className="w-full flex items-center justify-center gap-1.5 mt-1 px-2.5 py-1 rounded-xl hover:bg-stone-200/60 dark:hover:bg-[#242c3b] text-[11px] font-medium text-stone-500 dark:text-stone-400 cursor-pointer transition"
                          >
                            <Wrench className="w-3 h-3 shrink-0" />
                            <span>Open Tool Studio</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Compact Center Brand Trigger: tap to expand composer back to full width */}
              {showCompactComposer && (
                <button
                  type="button"
                  id="btn-expand-composer"
                  onClick={expandComposerAndFocus}
                  className="flex-1 min-w-0 px-2 py-1 text-center text-[13px] font-extrabold tracking-tight text-stone-950 dark:text-white truncate cursor-text hover:opacity-80 transition"
                  title="Tap to expand typing box"
                  aria-label="Tap to type in M2 Intelligence AI"
                >
                  M2 Intelligence AI
                </button>
              )}

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Dictate Voice Button */}
                <button
                  type="button"
                  onClick={() => {
                    if (showCompactComposer) setIsComposerCompact(false);
                    void handleToggleVoiceRecord();
                  }}
                  disabled={isProcessing || isTranscribing}
                  className={`${
                    showCompactComposer ? 'w-9 h-9' : 'p-2 min-w-[40px] min-h-[40px]'
                  } rounded-full transition cursor-pointer inline-flex items-center justify-center shrink-0 ${
                    isRecording
                      ? 'bg-rose-600 text-white animate-pulse'
                      : isTranscribing
                      ? 'bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200'
                      : 'text-stone-700 dark:text-stone-300 hover:bg-stone-400/40 dark:hover:bg-stone-800'
                  }`}
                  title={isRecording ? 'Stop recording & transcribe' : 'Dictate by voice'}
                  aria-label={isRecording ? 'Stop recording' : 'Voice dictation'}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isRecording ? (
                    <Square className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                {/* ChatGPT-style Live Voice Mode OR Send / Stop */}
                {showCompactComposer ? (
                  <button
                    type="button"
                    id="btn-compact-voice-mode"
                    onClick={() => {
                      if (onOpenVoiceMode) onOpenVoiceMode();
                      else setLocalVoiceModeOpen(true);
                    }}
                    className="m2-skin-primary-btn w-9 h-9 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-85 transition cursor-pointer inline-flex items-center justify-center shrink-0"
                    title="Use Voice Mode"
                    aria-label="Open Voice Mode"
                  >
                    <AudioLines className="w-4 h-4" />
                  </button>
                ) : isProcessing ? (
                  <div className="flex items-center gap-1.5">
                    {(input.trim().length > 0 || stagedAttachments.length > 0) && (
                      <button
                        id="btn-queue-chat"
                        type="submit"
                        disabled={isTranscribing}
                        className="w-10 h-10 rounded-full bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-40 transition cursor-pointer inline-flex items-center justify-center relative"
                        title="Add to waiting queue"
                        aria-label="Add to waiting queue"
                      >
                        <ArrowUp className="w-4 h-4" />
                        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-[8px] font-bold flex items-center justify-center border border-white dark:border-stone-900">
                          +
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCancelProcessing}
                      className="m2-skin-primary-btn w-10 h-10 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-85 transition cursor-pointer inline-flex items-center justify-center"
                      title="Stop generating"
                      aria-label="Stop generating"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                ) : input.trim().length > 0 || stagedAttachments.length > 0 ? (
                  <button
                    id="btn-submit-chat"
                    type="submit"
                    disabled={isTranscribing}
                    className="m2-skin-primary-btn w-10 h-10 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-85 disabled:opacity-40 transition cursor-pointer inline-flex items-center justify-center"
                    title="Send message"
                    aria-label="Send message"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenVoiceMode) onOpenVoiceMode();
                      else setLocalVoiceModeOpen(true);
                    }}
                    className="m2-skin-primary-btn w-10 h-10 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-85 transition cursor-pointer inline-flex items-center justify-center"
                    title="Use Voice Mode"
                    aria-label="Open Voice Mode"
                  >
                    <AudioLines className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </form>

            {showCompactComposer && (
              <button
                type="button"
                id="btn-compact-refresh-app"
                onClick={() => {
                  setIsRefreshingApp(true);
                  window.location.reload();
                }}
                disabled={isRefreshingApp}
                aria-label="Refresh app"
                title="Refresh app"
                className="m2-skin-card relative z-10 w-10 h-10 rounded-full border border-[#bfd0e6] dark:border-[#2a384d] bg-[#e8edf5]/95 dark:bg-[#1b2434] hover:bg-[#dce5f2] dark:hover:bg-[#253147] text-stone-800 dark:text-stone-100 shadow-sm inline-flex items-center justify-center shrink-0 cursor-pointer transition active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${isRefreshingApp ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>
      </div>
        );
      })()}

      {/* Navigation Drawer Sheet (if standalone without parent drawer) */}
      {!onOpenNav && (
        <NavigationDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
          onOpenNotes={() => openNotesWorkspace(input.trim() ? input : undefined)}
          currentConversationId={activeConv.id}
          activeTab={activeTab}
          onTabChange={onTabChange}
        />
      )}

      {/* Fullscreen Visualization Viewer Modal */}
      {zoomModal.isOpen && (
        <Suspense fallback={null}>
          <VisualizationViewerModal
            isOpen={zoomModal.isOpen}
            onClose={() => setZoomModal({ ...zoomModal, isOpen: false })}
            title={zoomModal.title}
            type={zoomModal.type}
            content={zoomModal.content}
          />
        </Suspense>
      )}

      {/* Package Inspection Modal */}
      {selectedInspection && selectedInspection.packageInspection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-xs">
          <div className="m2-skin-modal bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden text-stone-900 dark:text-stone-100">
            <div className="m2-skin-modal-bar px-5 py-4 border-b border-stone-300 dark:border-stone-800 flex items-center justify-between bg-stone-300/75 dark:bg-[#111111]">
              <div className="flex items-center space-x-2">
                <FileArchive className="w-4 h-4 text-amber-600 dark:text-amber-500" />
                <span className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                  {selectedInspection.name} — Structure Inspection
                </span>
              </div>
              <button
                type="button"
                onClick={() => BackNavigationManager.getInstance().requestBack('modal:package_inspection')}
                className="text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-stone-800 dark:text-stone-300">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="m2-skin-card bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 block uppercase">Platform</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.detectedPlatform}</span>
                </div>
                <div className="m2-skin-card bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 block uppercase">Framework</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.detectedFramework || 'Standard'}</span>
                </div>
                <div className="m2-skin-card bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 block uppercase">Total Files</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.totalFiles}</span>
                </div>
                <div className="m2-skin-card bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 block uppercase">Security</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">Non-Executing</span>
                </div>
              </div>

              <div>
                <span className="font-semibold text-stone-900 dark:text-stone-200 block mb-2">
                  Package Entry Hierarchy:
                </span>
                <div className="border border-stone-400/60 dark:border-stone-700/80 rounded-xl max-h-60 overflow-y-auto bg-stone-300/50 dark:bg-[#111111] p-2 font-mono text-[11px] space-y-1">
                  {selectedInspection.packageInspection.fileEntries.map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between px-2 py-1 rounded hover:bg-stone-300 dark:hover:bg-[#1c1c1c]">
                      <span className="truncate">{entry.path}</span>
                      <span className="text-stone-600 dark:text-stone-400 text-[10px] ml-2 shrink-0">
                        {entry.isDirectory ? 'DIR' : `${entry.sizeBytes} B`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="m2-skin-modal-bar px-5 py-3 border-t border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex justify-end">
              <button
                type="button"
                onClick={() => BackNavigationManager.getInstance().requestBack('modal:package_inspection')}
                className="m2-skin-primary-btn px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional Passwordless Email & Public Access Identity Modal */}
      {isAccountModalOpen && (
        <Suspense fallback={null}>
          <AccountModal
            isOpen={isAccountModalOpen}
            onClose={() => setIsAccountModalOpen(false)}
            initialMode={accountModalMode}
          />
        </Suspense>
      )}

      {/* Interactive ChatGPT-style Voice Conversation Overlay */}
      {voiceOverlayOpen && (
        <Suspense fallback={null}>
          <VoiceModeOverlay
            isOpen={voiceOverlayOpen}
            onClose={() => {
              setLocalVoiceModeOpen(false);
              onCloseVoiceMode?.();
            }}
            chatEngine={chatEngine}
            voiceName={selectedVoice}
            onChangeVoice={(voice) => {
              const femaleVoice: GeminiVoiceName = voice === 'Zephyr' ? 'Zephyr' : 'Kore';
              setSelectedVoice(femaleVoice);
              SettingsManager.getInstance().updateSettings({ defaultVoiceName: femaleVoice });
            }}
          />
        </Suspense>
      )}

      {/* Notes & Universal Search Drawer */}
      {notesOpen && (
        <Suspense fallback={null}>
          <NotesSearchDrawer
            isOpen={notesOpen}
            onClose={closeNotesWorkspace}
            initialDraftContent={notesInitialDraft}
            initialSearchQuery={notesInitialQuery}
            onSendToAI={(text) => {
              void sendPrompt(text);
            }}
            onInsertToComposer={(text) => {
              setInput((prev) => (prev.trim() ? `${prev}\n\n${text}` : text));
              setTimeout(() => textareaRef.current?.focus(), 40);
            }}
          />
        </Suspense>
      )}

      {/* Full-Spectrum In-Chat App Development Environment (Never Leaves Chat Area) */}
      {isAppBuilderOpen && (
        <Suspense fallback={null}>
          <InChatAppBuilder
            isOpen={isAppBuilderOpen}
            returnChatTitle={activeConv.title}
            onGoBackToChat={() => setIsAppBuilderOpen(false)}
            onClose={() => setIsAppBuilderOpen(false)}
            chatMessages={messages}
            isChatProcessing={isProcessing}
            chatPipelineProgress={pipelineProgress?.stageDescription || null}
            onSendChatMessage={(text) => {
              void sendPrompt(text);
            }}
            onStopChat={handleCancelProcessing}
            onRegenerateChatMessage={(msg) => {
              void handleRegenerateMessage(msg);
            }}
            pendingCodeImport={pendingCodeImport}
            onConsumePendingCodeImport={() => setPendingCodeImport(null)}
            onPostSummaryToChat={(summaryText) => {
              setIsAppBuilderOpen(false);
              void sendPrompt(summaryText);
            }}
          />
        </Suspense>
      )}
    </div>
  );
};
