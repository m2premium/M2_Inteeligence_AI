/**
 * M2 Intelligence AI - ChatGPT-Style Conversational & Voice Interface
 */

import React, { useState, useEffect, useRef } from 'react';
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
} from 'lucide-react';
import { GeminiSparkleIcon } from './GeminiSparkleIcon.js';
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
import { ConversationStore, type SavedConversation } from '../core/chat/ConversationStore.js';
import { CloudSyncManager } from '../core/sync/CloudSyncManager.js';
import { NavigationDrawer } from './NavigationDrawer.js';
import { VisualizationViewerModal } from './VisualizationViewerModal.js';
import { MessageRenderer } from './MessageRenderer.js';
import { AccountModal } from './AccountModal.js';
import { VoiceModeOverlay } from './VoiceModeOverlay.js';
import { NotesSearchDrawer } from './NotesSearchDrawer.js';
import { NotesSearchStore, MAX_NOTE_CHARS } from '../core/knowledge/NotesSearchStore.js';
import { AccountManager } from '../core/auth/AccountManager.js';
import { SettingsManager } from '../core/settings/SettingsManager.js';
import type { ActiveTab } from './Header.js';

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
}

interface M2PluginOption {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const M2_COMPOSER_PLUGINS: readonly M2PluginOption[] = [
  {
    id: 'web_search',
    label: 'Web Search',
    description: 'Live web & multilingual grounding',
    icon: Globe,
  },
  {
    id: 'code_expert',
    label: 'Code Expert',
    description: 'Multi-language coding & debugging',
    icon: Code2,
  },
  {
    id: 'knowledge_base',
    label: 'Knowledge Base',
    description: 'Hybrid encyclopedia & memory recall',
    icon: BookOpen,
  },
  {
    id: 'visualization',
    label: 'Charts & Visuals',
    description: 'Structured tables & chart generation',
    icon: BarChart3,
  },
];

const DEFAULT_ACTIVE_PLUGINS = ['web_search', 'code_expert', 'knowledge_base'];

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
}) => {
  const convStore = ConversationStore.getInstance();

  const [activeConv, setActiveConv] = useState<SavedConversation>(() => convStore.getActiveConversation());
  const [messages, setMessages] = useState<readonly ChatMessage[]>(() => {
    const active = convStore.getActiveConversation();
    if (active.messages && active.messages.length > 0) return active.messages;
    const history = chatEngine?.getConversationHistory();
    if (history && history.length > 0) return history;
    return [];
  });
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [pipelineProgress, setPipelineProgress] = useState<MultimodalProcessingProgress | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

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
  const [activePlugins, setActivePlugins] = useState<string[]>(DEFAULT_ACTIVE_PLUGINS);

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

  const attachMenuRef = useRef<HTMLDivElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageStreamRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const isProcessingRef = useRef(false);
  const activeConvIdRef = useRef(activeConv.id);
  const activeCaptureRef = useRef<ActiveAudioCapture | null>(null);
  const stopWebSpeechRef = useRef<(() => void) | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAutoSpokenIdRef = useRef<string | null>(null);

  const audioService = useRef(new AudioVoiceService());
  const docProcessor = useRef(new DocumentProcessor());
  const imageService = useRef(new ImageUnderstandingService());
  const packageInspector = useRef(new PackageArchiveInspector());

  // Close attachment popover on outside click or Escape
  useEffect(() => {
    if (!isAttachMenuOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (attachMenuRef.current && target && !attachMenuRef.current.contains(target)) {
        setIsAttachMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAttachMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isAttachMenuOpen]);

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
    if (active && active.messages && active.messages.length > 0) {
      const sanitized = active.messages.map((m) =>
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
      setActiveConv(active);

      const engineHistory = chatEngine.getConversationHistory();
      const engineStreaming = engineHistory.some((m) => m.metadata?.streaming === true);
      if ((isProcessingRef.current || engineStreaming) && !switchedConversation) {
        return;
      }

      if (switchedConversation) {
        activeConvIdRef.current = active.id;
        if (typeof (chatEngine as any).loadConversation === 'function') {
          (chatEngine as any).loadConversation(active.messages);
        }
        setMessages(active.messages);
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
    setShowScrollToBottom(hasLongChat && distanceFromBottom > 120);
  };

  const scrollToBottom = () => {
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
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

    setIsStagingFile(true);
    setUploadProgress(20);
    const newAttachments: MultimodalAttachment[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const name = file.name;
      const type = file.type || 'application/octet-stream';
      const lower = name.toLowerCase();

      try {
        setUploadProgress(40 + Math.round((i / files.length) * 40));
        const buffer = await file.arrayBuffer();

        if (lower.endsWith('.zip') || lower.endsWith('.m2pkg') || lower.endsWith('.tar') || lower.endsWith('.gz')) {
          const inspection = await packageInspector.current.inspectAndHandoffPackage(name, buffer);
          const richDigest = packageInspector.current.buildRichArchitectureDigest(inspection);
          newAttachments.push({
            id: `pkg-${Date.now()}-${i}`,
            name,
            modality: 'package_archive',
            mimeType: type || 'application/zip',
            sizeBytes: file.size,
            extractedText: richDigest,
            packageInspection: inspection,
            securityScan: inspection.securityVerdict,
            provenance: {
              id: `prov-pkg-${Date.now()}`,
              source: 'user_upload',
              originName: name,
              mimeType: type,
              sha256: `sha256-${buffer.byteLength}`,
              timestamp: Date.now(),
              verifiedByUser: true,
            },
          });
        } else if (type.startsWith('image/') || lower.match(/\.(png|jpe?g|webp|gif|svg|bmp)$/)) {
          const img = await imageService.current.processImage(name, type || 'image/png', buffer);
          newAttachments.push(img);
        } else if (type.startsWith('video/') || lower.match(/\.(mp4|webm|mov|m4v|mkv|avi)$/)) {
          const vid = await docProcessor.current.processMediaFile(name, type || 'video/mp4', buffer, 'video');
          newAttachments.push(vid);
        } else if (type.startsWith('audio/') || lower.match(/\.(mp3|wav|m4a|ogg|flac|aac|opus)$/)) {
          const aud = await docProcessor.current.processMediaFile(name, type || 'audio/mpeg', buffer, 'audio');
          newAttachments.push(aud);
        } else {
          const doc = await docProcessor.current.processDocument(name, type || 'text/plain', buffer);
          newAttachments.push(doc);
        }
      } catch (err) {
        console.error('Error processing attachment:', err);
      }
    }

    setUploadProgress(100);
    setTimeout(() => setUploadProgress(null), 500);
    setStagedAttachments((prev) => [...prev, ...newAttachments]);
    setIsStagingFile(false);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleTogglePlugin = (pluginId: string) => {
    setActivePlugins((prev) =>
      prev.includes(pluginId) ? prev.filter((id) => id !== pluginId) : [...prev, pluginId]
    );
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
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);

    const textToSend =
      promptText.trim() ||
      (attachmentsToSend.length > 0
        ? 'Analyze these attached files thoroughly, explain what they contain (including modules, architecture, rules, data, audio/video/image details), and remember them in permanent knowledge.'
        : '');
    setInput('');
    setStagedAttachments([]);
    isProcessingRef.current = true;
    setIsProcessing(true);
    setPipelineProgress(
      attachmentsToSend.length > 0
        ? {
            stage: 'INPUT',
            stageDescription: 'Analyzing attachments...',
            progressPercent: 20,
            activeComponent: 'MultimodalInterface',
            timestamp: Date.now(),
          }
        : null
    );

    const controller = new AbortController();
    setAbortController(controller);

    try {
      await chatEngine.postUserMessage(
        textToSend,
        attachmentsToSend,
        (progress) => setPipelineProgress(progress),
        controller.signal,
        { thinkHarder, activePlugins }
      );
    } catch (err) {
      console.error('Failed to send message:', err);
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
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!input.trim() && stagedAttachments.length === 0) || isProcessingRef.current) return;

    if (isRecording) {
      await handleToggleVoiceRecord();
    }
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
          { thinkHarder, activePlugins }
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
          { thinkHarder, activePlugins }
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

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 w-full bg-white dark:bg-[#212121] overflow-hidden transition-colors relative">
      {/* Message Stream Wrapper (anchors bottom-right scroll-to-bottom button cleanly above composer) */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={messageStreamRef}
          onScroll={updateScrollState}
          className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6"
        >
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8 space-y-7 max-w-2xl mx-auto">
            <div className="space-y-2.5">
              <div className="w-11 h-11 mx-auto rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200/80 dark:border-stone-700 flex items-center justify-center">
                <GeminiSparkleIcon className="w-6 h-6" />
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
                  className="p-3.5 text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#2a2a2a] hover:bg-stone-100 dark:hover:bg-[#323232] transition cursor-pointer"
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

            {/* Subtle Account / Guest Session Link Bar */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2 text-xs text-stone-700 dark:text-stone-300 bg-stone-200/90 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 px-3.5 py-1.5 rounded-full mx-auto">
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

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isStreaming = Boolean(msg.metadata?.streaming);
          const isEditing = editingMsgId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 max-w-3xl mx-auto w-full ${
                isUser ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 flex items-center justify-center shrink-0 mt-1">
                  <GeminiSparkleIcon className="w-4 h-4 shrink-0" />
                </div>
              )}

              <div
                className={`min-w-0 ${
                  isUser
                    ? isEditing
                      ? 'w-full max-w-2xl bg-stone-300/75 dark:bg-[#141414] rounded-2xl p-3.5 border border-stone-400/70 dark:border-stone-700/80'
                      : 'max-w-[85%] sm:max-w-[75%] bg-stone-300/75 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700/60 rounded-3xl px-4 py-3 text-stone-900 dark:text-stone-100'
                    : 'flex-1 max-w-full pt-0.5'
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
                      className="w-full bg-stone-200 dark:bg-[#1a1a1a] border border-stone-400/70 dark:border-stone-700 rounded-xl p-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-500 resize-none"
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
                    isThinking={msg.metadata?.isThinking}
                    isUser={isUser}
                    isStreaming={isStreaming}
                    isInterrupted={Boolean(msg.metadata?.interrupted)}
                    errorNotice={msg.metadata?.errorNotice}
                    onExpandVisualization={(type, content, title) =>
                      setZoomModal({ isOpen: true, type, content, title })
                    }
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

        {/* Waiting / Thinking Indicator before first streamed token arrives */}
        {isProcessing && !messages.some((m) => m.metadata?.streaming === true) && (
          <div className="flex items-center gap-3 max-w-3xl mx-auto w-full">
            <div className="w-7 h-7 rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 flex items-center justify-center shrink-0">
              <GeminiSparkleIcon className="w-4 h-4 animate-pulse" />
            </div>
            <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
              <span className="w-2.5 h-2.5 rounded-full bg-stone-400 dark:bg-stone-500 animate-pulse" />
              <span>{pipelineProgress?.stageDescription || 'Thinking...'}</span>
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
        <div className="w-full max-w-3xl mx-auto px-4">
          <div className="w-full bg-stone-200 dark:bg-stone-800 h-1 rounded-full overflow-hidden">
            <div
              className="bg-stone-800 dark:bg-stone-200 h-1 transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Centered ChatGPT-Style Floating Composer */}
      <div className="px-3 sm:px-6 pb-3 sm:pb-5 pt-1 bg-white dark:bg-[#212121] shrink-0">
        <div className="max-w-3xl mx-auto space-y-2">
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
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-stone-200/90 dark:bg-[#191919] border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-stone-800 dark:text-stone-200">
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

          {/* Staged Attachments Preview */}
          {stagedAttachments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-1">
              {stagedAttachments.map((att, attIdx) => (
                <div
                  key={`${att.id || 'staged'}-${attIdx}`}
                  className="inline-flex items-center space-x-2 bg-stone-200/90 dark:bg-[#191919] border border-stone-300 dark:border-stone-700 px-2.5 py-1.5 rounded-xl text-xs text-stone-900 dark:text-stone-100"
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

          <form
            onSubmit={handleSend}
            className="rounded-3xl border border-stone-400/70 dark:border-stone-700/80 bg-stone-300/75 dark:bg-[#141414] px-3 py-2 shadow-sm focus-within:border-stone-500 dark:focus-within:border-stone-500 transition-colors relative"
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

            <textarea
              ref={textareaRef}
              id="input-chat-prompt"
              rows={1}
              value={input}
              onChange={(e) => {
                const val = e.target.value;
                setInput(val);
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
              className="w-full bg-transparent px-2 py-1.5 text-[15px] text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-hidden resize-none max-h-[180px] leading-relaxed select-text"
            />

            <div className="flex items-center justify-between pt-1">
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
                      : 'bg-stone-200/90 dark:bg-[#222222] text-stone-800 dark:text-stone-200 border-stone-400/60 dark:border-stone-700/80 hover:bg-stone-300 dark:hover:bg-[#2c2c2c]'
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

                {/* Active Think Harder Pill */}
                {thinkHarder && (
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

                {/* ChatGPT-Style Floating Vertical Popover Menu */}
                {isAttachMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Attachment and capability options"
                    className="absolute bottom-full left-0 mb-3 w-64 rounded-2xl border border-stone-300 dark:border-stone-700/80 bg-stone-200/95 dark:bg-[#1b1b1b] backdrop-blur-md shadow-2xl p-1.5 z-40 text-stone-900 dark:text-stone-100"
                  >
                    {attachMenuView === 'main' ? (
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsAttachMenuOpen(false);
                            cameraInputRef.current?.click();
                          }}
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-300/90 dark:bg-[#2a2a2a] flex items-center justify-center shrink-0">
                            <Camera className="w-4 h-4 text-stone-800 dark:text-stone-200" />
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
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-300/90 dark:bg-[#2a2a2a] flex items-center justify-center shrink-0">
                            <ImageIcon className="w-4 h-4 text-stone-800 dark:text-stone-200" />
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
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-300/90 dark:bg-[#2a2a2a] flex items-center justify-center shrink-0">
                            <Paperclip className="w-4 h-4 text-stone-800 dark:text-stone-200" />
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
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a] transition cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-stone-300/90 dark:bg-[#2a2a2a] flex items-center justify-center shrink-0">
                              <AtSign className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                            </span>
                            <span className="text-[14px] font-medium">Plugins</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-stone-300 dark:bg-[#2d2d2d] text-stone-700 dark:text-stone-300">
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
                              ? 'bg-stone-300/90 dark:bg-[#2a2a2a]'
                              : 'hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-stone-300/90 dark:bg-[#2a2a2a] flex items-center justify-center shrink-0">
                              <Gauge
                                className={`w-4 h-4 ${
                                  thinkHarder
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-stone-800 dark:text-stone-200'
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
                          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a] transition cursor-pointer text-left"
                        >
                          <span className="w-8 h-8 rounded-full bg-stone-300/90 dark:bg-[#2a2a2a] flex items-center justify-center shrink-0">
                            <StickyNote className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="text-[14px] font-medium block">Notes &amp; Search</span>
                            <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                              Paste long notes, search &amp; send to AI
                            </span>
                          </div>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => setAttachMenuView('main')}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-stone-300/70 dark:hover:bg-[#2a2a2a] text-xs font-semibold text-stone-700 dark:text-stone-300 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4 shrink-0" />
                          <span>Plugins</span>
                        </button>

                        <div className="border-t border-stone-300 dark:border-stone-800 pt-1 space-y-0.5">
                          {M2_COMPOSER_PLUGINS.map((plugin) => {
                            const Icon = plugin.icon;
                            const isEnabled = activePlugins.includes(plugin.id);
                            return (
                              <button
                                key={plugin.id}
                                type="button"
                                onClick={() => handleTogglePlugin(plugin.id)}
                                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a] transition cursor-pointer text-left"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-7 h-7 rounded-full bg-stone-300/90 dark:bg-[#2a2a2a] flex items-center justify-center shrink-0">
                                    <Icon className="w-3.5 h-3.5 text-stone-800 dark:text-stone-200" />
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
                                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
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

                        <div className="border-t border-stone-300 dark:border-stone-800 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAttachMenuOpen(false);
                              onTabChange('tool');
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-stone-300/80 dark:hover:bg-[#2a2a2a] text-xs font-medium text-stone-700 dark:text-stone-300 cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5 shrink-0" />
                            <span>Manage in Tool Studio</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {/* Dictate Voice Button */}
                <button
                  type="button"
                  onClick={handleToggleVoiceRecord}
                  disabled={isProcessing || isTranscribing}
                  className={`p-2 min-w-[40px] min-h-[40px] rounded-full transition cursor-pointer inline-flex items-center justify-center ${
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
                {isProcessing ? (
                  <button
                    type="button"
                    onClick={handleCancelProcessing}
                    className="w-10 h-10 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-85 transition cursor-pointer inline-flex items-center justify-center"
                    title="Stop generating"
                    aria-label="Stop generating"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : input.trim().length > 0 || stagedAttachments.length > 0 ? (
                  <button
                    id="btn-submit-chat"
                    type="submit"
                    disabled={isTranscribing}
                    className="w-10 h-10 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-85 disabled:opacity-40 transition cursor-pointer inline-flex items-center justify-center"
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
                    className="w-10 h-10 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-85 transition cursor-pointer inline-flex items-center justify-center"
                    title="Use Voice Mode"
                    aria-label="Open Voice Mode"
                  >
                    <AudioLines className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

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
      <VisualizationViewerModal
        isOpen={zoomModal.isOpen}
        onClose={() => setZoomModal({ ...zoomModal, isOpen: false })}
        title={zoomModal.title}
        type={zoomModal.type}
        content={zoomModal.content}
      />

      {/* Package Inspection Modal */}
      {selectedInspection && selectedInspection.packageInspection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-xs">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden text-stone-900 dark:text-stone-100">
            <div className="px-5 py-4 border-b border-stone-300 dark:border-stone-800 flex items-center justify-between bg-stone-300/75 dark:bg-[#111111]">
              <div className="flex items-center space-x-2">
                <FileArchive className="w-4 h-4 text-amber-600 dark:text-amber-500" />
                <span className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                  {selectedInspection.name} — Structure Inspection
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInspection(null)}
                className="text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-stone-800 dark:text-stone-300">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 block uppercase">Platform</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.detectedPlatform}</span>
                </div>
                <div className="bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 block uppercase">Framework</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.detectedFramework || 'Standard'}</span>
                </div>
                <div className="bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 block uppercase">Total Files</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.totalFiles}</span>
                </div>
                <div className="bg-stone-300/65 dark:bg-[#181818] p-2.5 rounded-xl border border-stone-400/60 dark:border-stone-700/80">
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

            <div className="px-5 py-3 border-t border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedInspection(null)}
                className="px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional Passwordless Email & Public Access Identity Modal */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        initialMode={accountModalMode}
      />

      {/* Interactive ChatGPT-style Voice Conversation Overlay */}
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

      {/* Notes & Universal Search Drawer */}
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
    </div>
  );
};
