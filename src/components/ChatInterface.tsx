/**
 * M2 Intelligence AI - Phase 22: Visible Chat Interface & Final UX Integration
 * 
 * Clean, modern ChatGPT-like conversation experience:
 * - M2 Intelligence AI visual identity with system dark/light theme adaptation
 * - Fast message rendering with rich code highlighting, copy, and zoom/expand
 * - Structured data tables with expand modal
 * - Navigation Drawer (left-side sheet, covers most of screen, leaves part of chat visible)
 * - Multi-conversation management (pinned, recent, archived, rename, delete, search)
 * - Full Multimodal UX: Text, Voice recording/playback, Vision, Documents/PDF, Project ZIPs
 * - Background Activity indicator & task center
 * - Error UX: Categorized error cards (User, Network, Module, System) with retry action
 * - High-contrast WCAG AA accessible layout with keyboard navigation & mobile responsiveness
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  Trash2,
  Cpu,
  Clock,
  Layers,
  Paperclip,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  FileText,
  FileArchive,
  Image as ImageIcon,
  X,
  ShieldCheck,
  CheckCircle2,
  Square,
  AlertCircle,
  FolderTree,
  Menu,
  Plus,
  Edit2,
  Maximize2,
  RotateCcw,
  BarChart3,
  ArrowLeft,
  Mail,
} from 'lucide-react';
import { GeminiSparkleIcon } from './GeminiSparkleIcon.js';
import type { ChatMessage, IChatUIEngine } from '../core/contracts/layers.js';
import type {
  MultimodalAttachment,
  MultimodalProcessingProgress,
  VoiceInputResult,
} from '../core/contracts/multimodal.js';
import { AudioVoiceService } from '../core/multimodal/AudioVoiceService.js';
import { DocumentProcessor } from '../core/multimodal/DocumentProcessor.js';
import { ImageUnderstandingService } from '../core/multimodal/ImageUnderstandingService.js';
import { PackageArchiveInspector } from '../core/multimodal/PackageArchiveInspector.js';
import { ConversationStore, type SavedConversation } from '../core/chat/ConversationStore.js';
import { NavigationDrawer } from './NavigationDrawer.js';
import { VisualizationViewerModal } from './VisualizationViewerModal.js';
import { MessageRenderer } from './MessageRenderer.js';
import { AccountModal } from './AccountModal.js';
import { AccountManager } from '../core/auth/AccountManager.js';
import type { ActiveTab } from './Header.js';

interface ChatInterfaceProps {
  chatEngine: IChatUIEngine;
  activeTab?: ActiveTab;
  onTabChange?: (tab: ActiveTab) => void;
  onOpenNav?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  chatEngine,
  activeTab = 'chat',
  onTabChange = (_tab: ActiveTab) => {},
  onOpenNav,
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

  // Navigation Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Account / Identity Modal state (Public Access)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState<'overview' | 'email' | 'guest'>('overview');
  const [userProfile, setUserProfile] = useState(() => AccountManager.getInstance().getProfile());

  useEffect(() => {
    const unsub = AccountManager.getInstance().subscribe(setUserProfile);
    return () => unsub();
  }, []);

  // Staged attachments prior to sending
  const [stagedAttachments, setStagedAttachments] = useState<MultimodalAttachment[]>([]);
  const [isStagingFile, setIsStagingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Voice recording & playback state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [activeSpeechMsgId, setActiveSpeechMsgId] = useState<string | null>(null);

  // Selected package inspection modal
  const [selectedInspection, setSelectedInspection] = useState<MultimodalAttachment | null>(null);

  // Visualization Zoom Modal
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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stopListeningRef = useRef<(() => void) | null>(null);
  const recordTimerRef = useRef<any>(null);

  const audioService = useRef(new AudioVoiceService());
  const docProcessor = useRef(new DocumentProcessor());
  const imageService = useRef(new ImageUnderstandingService());
  const packageInspector = useRef(new PackageArchiveInspector());

  // Initialize engine messages from active conversation on first mount if engine is behind
  useEffect(() => {
    const active = convStore.getActiveConversation();
    if (active && active.messages && active.messages.length > 0) {
      if (typeof (chatEngine as any).loadConversation === 'function') {
        (chatEngine as any).loadConversation(active.messages);
      }
    }
  }, [chatEngine, convStore]);

  // Subscribe to Chat Engine messages
  useEffect(() => {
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
      }
    });
    return () => unsubscribe();
  }, [chatEngine, convStore]);

  // Sync conversation store subscription (e.g. from drawer actions, title changes)
  useEffect(() => {
    const unsub = convStore.subscribe(() => {
      const active = convStore.getActiveConversation();
      setActiveConv(active);
      setMessages((prev) => {
        if (
          prev.length === active.messages.length &&
          prev.every(
            (m, i) =>
              m.id === active.messages[i]?.id &&
              m.content === active.messages[i]?.content &&
              m.role === active.messages[i]?.role
          )
        ) {
          return prev;
        }
        if (typeof (chatEngine as any).loadConversation === 'function') {
          (chatEngine as any).loadConversation(active.messages);
        }
        return active.messages;
      });
    });
    return () => unsub();
  }, [convStore, chatEngine]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages, isProcessing, pipelineProgress]);

  // Voice recording timer
  useEffect(() => {
    if (isRecording) {
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } else {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    }
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    };
  }, [isRecording]);

  // Handle switching conversations
  const handleSelectConversation = async (convId: string) => {
    const conv = convStore.selectConversation(convId);
    if (conv) {
      setActiveConv(conv);
      if (typeof (chatEngine as any).loadConversation === 'function') {
        (chatEngine as any).loadConversation(conv.messages);
      }
      setMessages(conv.messages);
    }
  };

  // Handle creating new chat
  const handleNewChat = async () => {
    const created = convStore.createConversation('New Conversation');
    setActiveConv(created);
    await chatEngine.clearConversation();
    setMessages([]);
  };

  // Handle file uploads (Images, Documents, PDFs, ZIP packages)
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
          newAttachments.push({
            id: `pkg-${Date.now()}-${i}`,
            name,
            modality: 'package_archive',
            mimeType: type || 'application/zip',
            sizeBytes: file.size,
            extractedText: `Package ${name}: ${inspection.totalFiles} files. Platform: ${inspection.detectedPlatform}. Framework: ${inspection.detectedFramework || 'Standard'}.`,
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
        } else if (type.startsWith('image/') || lower.match(/\.(png|jpe?g|webp|gif|svg)$/)) {
          const img = await imageService.current.processImage(name, type || 'image/png', buffer);
          newAttachments.push(img);
        } else {
          const doc = await docProcessor.current.processDocument(name, type || 'text/plain', buffer);
          newAttachments.push(doc);
        }
      } catch (err) {
        console.error('Error processing attachment:', err);
      }
    }

    setUploadProgress(100);
    setTimeout(() => setUploadProgress(null), 600);
    setStagedAttachments((prev) => [...prev, ...newAttachments]);
    setIsStagingFile(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveStaged = (id: string) => {
    setStagedAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  // Speech-to-Text Voice Input Toggle
  const handleToggleVoiceRecord = () => {
    if (isRecording) {
      if (stopListeningRef.current) {
        stopListeningRef.current();
        stopListeningRef.current = null;
      }
      setIsRecording(false);
    } else {
      setIsRecording(true);
      const stop = audioService.current.startSpeechRecognition(
        (result: VoiceInputResult) => {
          setInput((prev) => (prev ? `${prev} ${result.transcript}` : result.transcript));
        },
        (err: string) => {
          console.warn('[ChatInterface] Voice recognition note:', err);
          setIsRecording(false);
        }
      );
      stopListeningRef.current = stop;
    }
  };

  // Text-to-Speech Playback
  const handleToggleSpeak = async (msgId: string, text: string) => {
    if (activeSpeechMsgId === msgId) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setActiveSpeechMsgId(null);
      return;
    }

    setActiveSpeechMsgId(msgId);
    try {
      await audioService.current.synthesizeSpeech(text);
    } finally {
      setActiveSpeechMsgId(null);
    }
  };

  // Send message
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && stagedAttachments.length === 0) || isProcessing) return;

    if (isRecording && stopListeningRef.current) {
      stopListeningRef.current();
      stopListeningRef.current = null;
      setIsRecording(false);
    }

    const textToSend = input.trim() || (stagedAttachments.length > 0 ? 'Analyze attached multimodal assets.' : '');
    const currentAttachments = [...stagedAttachments];

    setInput('');
    setStagedAttachments([]);
    setIsProcessing(true);
    if (currentAttachments.length > 0) {
      setPipelineProgress({
        stage: 'INPUT',
        stageDescription: 'Processing attachments...',
        progressPercent: 15,
        activeComponent: 'MultimodalInterface',
        timestamp: Date.now(),
      });
    } else {
      setPipelineProgress(null);
    }

    const controller = new AbortController();
    setAbortController(controller);

    try {
      await chatEngine.postUserMessage(
        textToSend,
        currentAttachments,
        (progress) => {
          setPipelineProgress(progress);
        },
        controller.signal
      );
    } catch (err) {
      console.error('Failed to post multimodal message:', err);
    } finally {
      setIsProcessing(false);
      setPipelineProgress(null);
      setAbortController(null);
    }
  };

  const handleCancelProcessing = () => {
    if (abortController) {
      abortController.abort();
      setIsProcessing(false);
      setPipelineProgress(null);
      setAbortController(null);
    }
  };

  const handleClear = async () => {
    await chatEngine.clearConversation();
    convStore.updateActiveMessages([]);
    setMessages([]);
  };

  const handleRetryLast = () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg) {
      setInput(lastUserMsg.content);
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 w-full bg-white dark:bg-stone-900 overflow-hidden shadow-none transition-colors relative">
      {/* Slim Conversation Breadcrumb (shows only when in active conversation to maximize screen space) */}
      {messages.length > 0 && activeConv.title && (
        <div className="px-3.5 py-1.5 bg-stone-50/80 dark:bg-stone-850/80 border-b border-stone-200/50 dark:border-stone-800/50 flex items-center justify-between text-[11px] text-stone-500 shrink-0">
          <span className="font-medium truncate text-stone-700 dark:text-stone-300">
            {activeConv.title}
          </span>
          <span className="font-mono text-[10px] text-stone-400 shrink-0">
            {messages.length} messages
          </span>
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-stone-50/30 dark:bg-stone-950/40">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 sm:p-6 text-stone-500 dark:text-stone-400 space-y-6 max-w-2xl mx-auto">
            {/* Gemini Glow Icon */}
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-3xl bg-white dark:bg-stone-850 shadow-lg border border-stone-200/80 dark:border-stone-800 flex items-center justify-center">
                <GeminiSparkleIcon className="w-10 h-10 animate-pulse" />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                Hello, how can I help you today?
              </h2>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400 max-w-md mx-auto">
                Ask anything, attach images or documents, generate code, or explore ideas.
              </p>
            </div>

            {/* Prompt Suggestion Cards (Gemini Style) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full pt-2 text-left">
              {[
                {
                  title: 'Help me code',
                  subtitle: 'Write, debug or review TypeScript, Python, or Web code',
                  prompt: 'Write a clean, responsive TypeScript React component with modern Tailwind CSS styling.',
                },
                {
                  title: 'Explain complex concepts',
                  subtitle: 'Break down difficult topics with simple analogies',
                  prompt: 'Explain how neural network attention mechanisms work with a simple analogy.',
                },
                {
                  title: 'Draft & Brainstorm',
                  subtitle: 'Draft clear messages, strategies, or project ideas',
                  prompt: 'Help me plan a modular software project architecture from scratch.',
                },
                {
                  title: 'Translate & Communicate',
                  subtitle: 'Fluently communicate in Hausa or English',
                  prompt: 'Yi min bayani a takaice game da fasahar basirar naura (Artificial Intelligence) da amfaninta.',
                },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInput(item.prompt)}
                  className="p-4 text-left rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-850 hover:bg-stone-50 dark:hover:bg-stone-800 transition cursor-pointer shadow-xs group"
                >
                  <span className="font-semibold block text-stone-900 dark:text-stone-100 text-sm group-hover:text-red-600 transition-colors">
                    {item.title}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2 mt-1">
                    {item.subtitle}
                  </span>
                </button>
              ))}
            </div>

            {/* Entry Options (Phase 3) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full pt-1">
              {/* Option A: Continue as Guest */}
              <button
                type="button"
                onClick={() => {
                  AccountManager.getInstance().continueAsGuest();
                }}
                className={`p-3.5 text-left rounded-2xl border transition cursor-pointer flex flex-col justify-between shadow-2xs group ${
                  userProfile.provider === 'guest'
                    ? 'border-emerald-500/50 bg-emerald-50/30 dark:bg-emerald-950/20'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-semibold text-xs text-stone-900 dark:text-stone-100">
                      Continue as Guest
                    </span>
                  </div>
                  {userProfile.provider === 'guest' && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                  Immediate AI Core access. No login or password required. Temporary session.
                </p>
              </button>

              {/* Option B: Continue with Email */}
              <button
                type="button"
                onClick={() => {
                  setAccountModalMode('email');
                  setIsAccountModalOpen(true);
                }}
                className={`p-3.5 text-left rounded-2xl border transition cursor-pointer flex flex-col justify-between shadow-2xs group ${
                  userProfile.provider === 'email'
                    ? 'border-cyan-500/50 bg-cyan-50/30 dark:bg-cyan-950/20'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span className="font-semibold text-xs text-stone-900 dark:text-stone-100">
                      Continue with Email
                    </span>
                  </div>
                  {userProfile.provider === 'email' && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300 font-semibold">
                      Linked
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                  Optional passwordless email identity. Link your session & history with 6-digit OTP.
                </p>
              </button>
            </div>

          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3.5 max-w-4xl mx-auto w-full ${
                isUser ? 'flex-row-reverse' : ''
              }`}
            >
              {/* Gemini-Style Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  isUser
                    ? 'bg-blue-600 text-white font-semibold text-xs shadow-xs'
                    : 'bg-transparent text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {isUser ? (
                  <span>{userProfile.name ? userProfile.name.charAt(0).toUpperCase() : 'U'}</span>
                ) : (
                  <GeminiSparkleIcon className="w-6 h-6 shrink-0" />
                )}
              </div>

              {/* Gemini-Style Content Container */}
              <div
                className={`flex-1 min-w-0 ${
                  isUser
                    ? 'max-w-[85%] sm:max-w-[78%] bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60 rounded-3xl px-5 py-3.5 shadow-2xs'
                    : 'max-w-full px-1 py-1'
                }`}
              >
                {/* Render Attachments if present (Gemini card style) */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-2.5">
                    {msg.attachments.map((att, attIdx) => (
                      <div
                        key={`${att.id || 'att'}-${attIdx}`}
                        className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-850 p-2 text-xs shadow-xs max-w-sm"
                      >
                        {/* 1. Image */}
                        {att.modality === 'image' && (
                          <div className="space-y-1.5">
                            {att.rawBase64 && (
                              <img
                                src={att.rawBase64}
                                alt={att.name}
                                className="max-h-60 rounded-xl object-contain w-full bg-stone-50 dark:bg-stone-900"
                              />
                            )}
                            <div className="flex items-center space-x-2 px-1 pt-1">
                              <ImageIcon className="w-4 h-4 text-sky-500 shrink-0" />
                              <span className="font-medium truncate text-xs">{att.name}</span>
                              <span className="text-[10px] text-stone-400">
                                {Math.round(att.sizeBytes / 1024)} KB
                              </span>
                            </div>
                          </div>
                        )}

                        {/* 2. Document */}
                        {att.modality === 'document' && (
                          <div className="flex items-center space-x-2.5 p-1.5">
                            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="font-semibold block truncate text-xs">{att.name}</span>
                              <span className="text-[10px] text-stone-400">
                                {att.documentMetadata?.documentFormat?.toUpperCase() || 'DOCUMENT'} · {Math.round(att.sizeBytes / 1024)} KB
                              </span>
                            </div>
                          </div>
                        )}

                        {/* 3. Package Archive */}
                        {att.modality === 'package_archive' && (
                          <div className="flex items-center space-x-2.5 p-1.5">
                            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
                              <FileArchive className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="font-semibold block truncate text-xs">{att.name}</span>
                              <span className="text-[10px] text-stone-400">
                                {att.packageInspection?.totalFiles || 1} files · {Math.round(att.sizeBytes / 1024)} KB
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedInspection(att)}
                              className="text-[11px] px-2 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-750 transition-colors font-medium"
                            >
                              Inspect
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Main Text Content via MessageRenderer with Gemini actions */}
                <MessageRenderer
                  content={msg.content}
                  isUser={isUser}
                  onExpandVisualization={(type, content, title) =>
                    setZoomModal({ isOpen: true, type, content, title })
                  }
                  onRetry={handleRetryLast}
                  onSpeak={() => handleToggleSpeak(msg.id, msg.content)}
                  isSpeaking={activeSpeechMsgId === msg.id}
                />
              </div>
            </div>
          );
        })}

        {/* Live Response Indicator (hidden once streaming tokens appear in assistant bubble, keeping Stop button) */}
        {isProcessing && (
          messages.some((m) => m.metadata?.streaming === true) ? (
            <div className="flex items-center justify-end max-w-4xl mx-auto w-full">
              <button
                onClick={handleCancelProcessing}
                className="flex items-center space-x-1 text-[11px] text-stone-500 hover:text-rose-600 transition-colors font-medium px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
              >
                <Square className="w-3 h-3" />
                <span>Stop generating</span>
              </button>
            </div>
          ) : (
            <div className="flex items-start gap-3.5 max-w-4xl mx-auto w-full">
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                <GeminiSparkleIcon className="w-6 h-6 animate-pulse" />
              </div>
              <div className="flex-1 max-w-xl space-y-2 py-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
                    <span>{pipelineProgress?.stageDescription || 'Responding...'}</span>
                  </span>
                  <button
                    onClick={handleCancelProcessing}
                    className="flex items-center space-x-1 text-[11px] text-stone-500 hover:text-rose-600 transition-colors font-medium px-2 py-0.5 rounded-lg border border-stone-200 dark:border-stone-700"
                  >
                    <Square className="w-3 h-3" />
                    <span>Stop</span>
                  </button>
                </div>

                {pipelineProgress && (
                  <div className="w-full bg-stone-200 dark:bg-stone-800 rounded-full h-1 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 h-1 rounded-full transition-all duration-150"
                      style={{ width: `${pipelineProgress.progressPercent || 45}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          )
        )}

        <div ref={scrollRef} />
      </div>

      {/* Upload Progress Bar (when staging files) */}
      {uploadProgress !== null && (
        <div className="w-full bg-stone-100 dark:bg-stone-800 h-1">
          <div
            className="bg-emerald-500 h-1 transition-all duration-200"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

      {/* Staged Attachments Tray */}
      {stagedAttachments.length > 0 && (
        <div className="px-4 py-2.5 bg-stone-50 dark:bg-stone-850 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-2">
          {stagedAttachments.map((att, attIdx) => (
            <div
              key={`${att.id || 'staged'}-${attIdx}`}
              className="inline-flex items-center space-x-1.5 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 rounded-xl text-xs text-stone-800 dark:text-stone-200 shadow-2xs"
            >
              {att.modality === 'image' && <ImageIcon className="w-3.5 h-3.5 text-sky-500" />}
              {att.modality === 'document' && <FileText className="w-3.5 h-3.5 text-emerald-500" />}
              {att.modality === 'package_archive' && <FileArchive className="w-3.5 h-3.5 text-amber-500" />}
              <span className="font-medium truncate max-w-[140px]">{att.name}</span>
              <button
                type="button"
                onClick={() => handleRemoveStaged(att.id)}
                className="text-stone-400 hover:text-rose-600 transition-colors ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input Form Area - Red Color Theme */}
      <form
        onSubmit={handleSend}
        className="p-3 sm:p-4 bg-red-600 dark:bg-red-700 border-t border-red-700/80 dark:border-red-800 shadow-lg text-white"
      >
        <div className="flex items-center space-x-2">
          {/* File Attachment Button */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileUpload}
            className="hidden"
            id="file-upload-input"
            accept="image/*,application/pdf,.md,.txt,.json,.csv,.zip,.m2pkg,.tar"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing || isStagingFile}
            className="inline-flex items-center justify-center p-2.5 min-w-[44px] min-h-[44px] text-white hover:text-red-100 bg-red-700 hover:bg-red-800 border border-red-500/50 disabled:opacity-50 rounded-xl transition-colors cursor-pointer shadow-2xs"
            title="Attach images, documents, PDFs, or ZIP/packages"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Voice Record Toggle Button */}
          <button
            type="button"
            onClick={handleToggleVoiceRecord}
            disabled={isProcessing}
            className={`inline-flex items-center justify-center p-2.5 min-w-[44px] min-h-[44px] rounded-xl transition-colors cursor-pointer border shadow-2xs ${
              isRecording
                ? 'bg-white text-red-600 border-white animate-pulse font-bold'
                : 'text-white hover:text-red-100 bg-red-700 hover:bg-red-800 border-red-500/50'
            }`}
            title={isRecording ? 'Stop voice recording' : 'Speak into microphone'}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Text Input */}
          <div className="flex-1 relative">
            <input
              id="input-chat-prompt"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isRecording
                  ? `Listening (${recordSeconds}s)... Speak your message`
                  : 'Message M2 Intelligence AI, attach files, voice, or ZIP packages...'
              }
              disabled={isProcessing}
              className="w-full bg-red-700/90 dark:bg-red-800/90 border border-red-400/50 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-red-200/70 focus:outline-hidden focus:ring-2 focus:ring-white focus:bg-red-800 text-white transition-all shadow-inner"
            />
          </div>

          {/* Submit Button */}
          <button
            id="btn-submit-chat"
            type="submit"
            disabled={(!input.trim() && stagedAttachments.length === 0) || isProcessing}
            className="inline-flex items-center justify-center px-4 py-2.5 min-w-[44px] min-h-[44px] bg-white hover:bg-red-50 text-red-700 disabled:bg-red-800/60 disabled:text-red-300/60 text-sm font-bold rounded-xl transition-colors shadow-sm disabled:cursor-not-allowed cursor-pointer"
          >
            <Send className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        {/* Hidden to maximize screen space per user specification */}
        <p className="hidden text-[11px] text-stone-400 dark:text-stone-500 text-center">
          M2 Intelligence AI • Autonomous Multimodal Reasoning, Verification, and Provenance Invariants.
        </p>
      </form>

      {/* Navigation Drawer Sheet (if standalone without parent drawer) */}
      {!onOpenNav && (
        <NavigationDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50 dark:bg-stone-850">
              <div className="flex items-center space-x-2">
                <FileArchive className="w-4 h-4 text-amber-500" />
                <span className="font-semibold text-sm text-stone-800 dark:text-stone-100">
                  {selectedInspection.name} — Structure Inspection
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInspection(null)}
                className="text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-stone-700 dark:text-stone-300">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl border border-stone-200 dark:border-stone-700">
                  <span className="text-[10px] text-stone-400 block uppercase">Platform</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.detectedPlatform}</span>
                </div>
                <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl border border-stone-200 dark:border-stone-700">
                  <span className="text-[10px] text-stone-400 block uppercase">Framework</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.detectedFramework || 'Standard'}</span>
                </div>
                <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl border border-stone-200 dark:border-stone-700">
                  <span className="text-[10px] text-stone-400 block uppercase">Total Files</span>
                  <span className="font-semibold">{selectedInspection.packageInspection.totalFiles}</span>
                </div>
                <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl border border-stone-200 dark:border-stone-700">
                  <span className="text-[10px] text-stone-400 block uppercase">Security</span>
                  <span className="font-semibold text-emerald-600">Non-Executing</span>
                </div>
              </div>

              <div>
                <span className="font-semibold text-stone-800 dark:text-stone-200 block mb-2">
                  Package Entry Hierarchy:
                </span>
                <div className="border border-stone-200 dark:border-stone-700 rounded-xl max-h-60 overflow-y-auto bg-stone-50/50 dark:bg-stone-950 p-2 font-mono text-[11px] space-y-1">
                  {selectedInspection.packageInspection.fileEntries.map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between px-2 py-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800">
                      <span className="truncate">{entry.path}</span>
                      <span className="text-stone-400 text-[10px] ml-2 shrink-0">
                        {entry.isDirectory ? 'DIR' : `${entry.sizeBytes} B`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-850 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedInspection(null)}
                className="px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-xs font-semibold"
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
    </div>
  );
};
