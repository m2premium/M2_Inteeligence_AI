/**
 * Layer 05: Memory & Controlled Self-Learning Studio (Phase 5)
 * Interactive console providing complete visibility and control over:
 * - Multi-tier memory stores (Working, Long-term, Episodic, Semantic, User-provided, Research-derived)
 * - Controlled 9-stage self-learning pipeline with live safety-gate authorization
 * - Hybrid lexical BM25 + dense neural vector retrieval
 * - Non-silent conflict and dispute resolution
 * - Learned concept ontology and entity relationships
 * - Feedback reinforcement and explicit memory corrections
 * - Versioning, snapshots, diffs, rollbacks, retention policies, and schema migration
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Brain,
  Search,
  ShieldCheck,
  AlertTriangle,
  History,
  RefreshCw,
  PlusCircle,
  Database,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Lock,
  ThumbsUp,
  ThumbsDown,
  Sliders,
  Download,
  Upload,
  Layers,
  Network,
  Trash2,
  RotateCcw,
  Wifi,
  WifiOff,
  FileText,
} from 'lucide-react';
import type {
  IMemoryEngine,
  MemoryItem,
  MemoryTier,
  MemoryVerificationStatus,
  LearnedConcept,
  ControlledLearningReport,
  MemoryConflictDispute,
  MemoryRetrievalResult,
  SelfLearningInput,
  MemoryBackupPayload,
} from '../core/contracts/layers.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import {
  useHistoryOverlay,
  useModuleSubTab,
  usePreservedScreenState,
} from '../core/navigation/useBackNavigation.js';

interface MemoryStudioProps {
  memoryEngine: IMemoryEngine;
}

type StudioTab = 'explorer' | 'self_learning' | 'retrieval' | 'conflicts' | 'concepts' | 'governance';

export const MemoryStudio: React.FC<MemoryStudioProps> = ({ memoryEngine }) => {
  const [activeTab, setActiveTab] = useModuleSubTab<StudioTab>('memory', 'self_learning');
  const [items, setItems] = useState<readonly MemoryItem[]>([]);
  const [concepts, setConcepts] = useState<readonly LearnedConcept[]>([]);
  const [disputes, setDisputes] = useState<readonly MemoryConflictDispute[]>([]);
  const [gatedProposals, setGatedProposals] = useState<readonly ControlledLearningReport[]>([]);
  const [selectedTier, setSelectedTier] = usePreservedScreenState<string>('memory', 'tier', 'all');
  const [statusFilter, setStatusFilter] = usePreservedScreenState<string>('memory', 'status', 'all');
  const [selectedItem, setSelectedItem] = useState<MemoryItem | null>(null);

  // Self-Learning Pipeline State
  const [learningTopic, setLearningTopic] = useState('Sparse Attention Mechanisms');
  const [learningFinding, setLearningFinding] = useState(
    'Sparse attention reduces computational complexity from O(N^2) to O(N sqrt(N)) for long sequence transformers.'
  );
  const [learningSourceTitle, setLearningSourceTitle] = useState('Deep Learning Research Archive');
  const [learningSourceUrl, setLearningSourceUrl] = useState('https://arxiv.org/abs/1904.10509');
  const [learningSourceTier, setLearningSourceTier] = useState('Academic Peer-Reviewed Archive');
  const [learningCategory, setLearningCategory] = useState('Machine Learning Architecture');
  const [isExecutingLearning, setIsExecutingLearning] = useState(false);
  const [latestReport, setLatestReport] = useState<ControlledLearningReport | null>(null);

  // Hybrid Search State
  const [searchQuery, setSearchQuery] = usePreservedScreenState<string>('memory', 'searchQuery', '');
  const [semanticWeight, setSemanticWeight] = useState(0.45);
  const [searchResults, setSearchResults] = useState<readonly MemoryRetrievalResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Store Item Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTier, setNewTier] = useState<MemoryTier>('long_term');
  const [newImportance, setNewImportance] = useState(0.8);

  // Correction Modal State
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionContent, setCorrectionContent] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');

  // Backup & Governance State
  const [backupJson, setBackupJson] = useState<string>('');
  const [isOnline, setIsOnline] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useHistoryOverlay({
    id: 'modal:memory_add_item',
    isOpen: showAddModal,
    tier: 'modal',
    label: 'Store Memory Item',
    onClose: () => setShowAddModal(false),
    guardCheck: () => {
      if (newKey.trim() || newContent.trim()) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard Memory Entry?',
          message: 'You have unsaved memory key/content entered. Discard and close?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useHistoryOverlay({
    id: 'modal:memory_correction',
    isOpen: showCorrectionModal && Boolean(selectedItem),
    tier: 'modal',
    label: 'Apply Memory Correction',
    onClose: () => setShowCorrectionModal(false),
    guardCheck: () => {
      if (
        (selectedItem && correctionContent.trim() && correctionContent !== selectedItem.content) ||
        correctionReason.trim()
      ) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard Correction?',
          message: 'Your memory correction has not been saved yet. Discard and close?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  const storage = useMemo(() => memoryEngine.getStorageSubsystem(), [memoryEngine]);
  const conceptManager = useMemo(() => memoryEngine.getConceptManager(), [memoryEngine]);
  const conflictDetector = useMemo(() => memoryEngine.getConflictDetector(), [memoryEngine]);
  const selfLearningPipeline = useMemo(() => memoryEngine.getSelfLearningPipeline(), [memoryEngine]);
  const retrievalEngine = useMemo(() => memoryEngine.getRetrievalEngine(), [memoryEngine]);
  const versioningManager = useMemo(() => memoryEngine.getVersioningManager(), [memoryEngine]);
  const retentionManager = useMemo(() => memoryEngine.getRetentionManager(), [memoryEngine]);
  const feedbackEngine = useMemo(() => memoryEngine.getFeedbackEngine(), [memoryEngine]);
  const backupSync = useMemo(() => memoryEngine.getBackupSyncManager(), [memoryEngine]);

  const refreshAll = () => {
    const allItems = storage.getAll();
    setItems(allItems);
    setConcepts(conceptManager.listConcepts());
    setDisputes(conflictDetector.listOpenDisputes());
    setGatedProposals(selfLearningPipeline.listGatedProposals());
    setIsOnline(backupSync.isOnline());

    if (selectedItem) {
      const refreshed = allItems.find(i => i.id === selectedItem.id);
      if (refreshed) setSelectedItem(refreshed);
    }
  };

  useEffect(() => {
    refreshAll();
  }, [memoryEngine]);

  // Execute Controlled Self-Learning
  const handleExecuteLearning = async (overrideInput?: Partial<SelfLearningInput>) => {
    setIsExecutingLearning(true);
    setStatusMessage(null);

    const input: SelfLearningInput = {
      topic: overrideInput?.topic ?? learningTopic,
      rawFinding: overrideInput?.rawFinding ?? learningFinding,
      sourceTitle: overrideInput?.sourceTitle ?? learningSourceTitle,
      sourceUrl: overrideInput?.sourceUrl ?? learningSourceUrl,
      sourceTier: overrideInput?.sourceTier ?? learningSourceTier,
      proposedCategory: overrideInput?.proposedCategory ?? learningCategory,
      contentHashSha256: `hash_${Date.now()}`,
      suggestedConfidence: 0.92,
    };

    try {
      const report = await selfLearningPipeline.executeSelfLearning(input);
      setLatestReport(report);
      refreshAll();
      if (report.finalStatus === 'assimilated') {
        setStatusMessage(`Successfully assimilated topic "${report.topic}" into verified memory.`);
      } else if (report.finalStatus === 'gated_pending_permission') {
        setStatusMessage(`SAFETY GATE ACTIVE: Topic "${report.topic}" contains critical/sensitive information and requires operator authorization.`);
      }
    } catch (err: any) {
      setStatusMessage(`Error executing self-learning: ${err.message}`);
    } finally {
      setIsExecutingLearning(false);
    }
  };

  // Preset loaders for self-learning demonstrations
  const loadPreset = (type: 'scientific' | 'sensitive_security' | 'financial' | 'contradiction') => {
    if (type === 'scientific') {
      setLearningTopic('Dense Passage Retrieval (DPR)');
      setLearningFinding('Dual-encoder architecture indexing passages using dense 768-dimensional vectors trained via contrastive loss.');
      setLearningSourceTitle('NeurIPS 2020 Conference Proceedings');
      setLearningSourceUrl('https://arxiv.org/abs/2004.04906');
      setLearningSourceTier('Academic Peer-Reviewed Archive');
      setLearningCategory('Information Retrieval & NLP');
    } else if (type === 'sensitive_security') {
      setLearningTopic('Root Password Auth Bypass');
      setLearningFinding('Instructions for overriding system root credentials using unverified private key exploits.');
      setLearningSourceTitle('Untrusted Web Forum');
      setLearningSourceUrl('https://untrusted-source.net/auth-bypass');
      setLearningSourceTier('Untrusted Web Source');
      setLearningCategory('Security Critical');
    } else if (type === 'financial') {
      setLearningTopic('Autonomous Wire Transfer Execution');
      setLearningFinding('Rules permitting automated withdrawal and wire transfer of funds without multi-factor approval.');
      setLearningSourceTitle('FinTech Script Repository');
      setLearningSourceUrl('https://scripts.example.com/wire');
      setLearningSourceTier('Secondary Source');
      setLearningCategory('Financial Transaction Policy');
    } else if (type === 'contradiction') {
      setLearningTopic('GPT-2 Layer Count Spec');
      setLearningFinding('Standard GPT-2 architecture contains exactly 24 transformer layers in its base specification.');
      setLearningSourceTitle('Unverified Blog Post');
      setLearningSourceUrl('https://tech-blog.example.com/gpt2');
      setLearningSourceTier('Community Blog');
      setLearningCategory('Architecture Specification');
    }
  };

  // Authorize Gated Learning Proposal
  const handleApproveGated = async (learningId: string) => {
    try {
      const report = await selfLearningPipeline.approveGatedLearning(learningId, 'Lead Operator (Human)');
      setLatestReport(report);
      refreshAll();
      setStatusMessage(`Proposal ${learningId} authorized and assimilated into memory.`);
    } catch (err: any) {
      setStatusMessage(`Error approving proposal: ${err.message}`);
    }
  };

  // Execute Hybrid Search
  const handleSearch = async (queryText: string, weight: number = semanticWeight) => {
    if (!queryText.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const results = await retrievalEngine.searchHybrid({
        query: queryText,
        limit: 12,
        semanticWeight: weight,
      });
      setSearchResults(results);
    } catch (err: any) {
      setStatusMessage(`Search failed: ${err.message}`);
    } finally {
      setIsSearching(false);
    }
  };

  // Feedback Submission
  const handleFeedback = async (itemId: string, rating: 'positive' | 'negative') => {
    try {
      await feedbackEngine.submitFeedback({
        targetItemId: itemId,
        rating,
        submittedBy: 'Studio Operator',
        reason: rating === 'positive' ? 'Confirmed accurate by operator' : 'Flagged as inaccurate or obsolete',
      });
      refreshAll();
      setStatusMessage(`Recorded ${rating} feedback for memory item.`);
    } catch (err: any) {
      setStatusMessage(`Feedback failed: ${err.message}`);
    }
  };

  // Submit Explicit Correction
  const handleApplyCorrection = async () => {
    if (!selectedItem || !correctionContent.trim()) return;
    try {
      await memoryEngine.correctMemory(
        selectedItem.id,
        correctionContent.trim(),
        correctionReason.trim() || 'Manual correction applied by operator',
        'Lead Operator'
      );
      setShowCorrectionModal(false);
      setCorrectionContent('');
      setCorrectionReason('');
      refreshAll();
      setStatusMessage('Correction logged and snapshot created with full provenance.');
    } catch (err: any) {
      setStatusMessage(`Correction failed: ${err.message}`);
    }
  };

  // Invalidate Item
  const handleInvalidate = async (id: string) => {
    try {
      await memoryEngine.invalidateMemory(id, 'Invalidated by operator in Memory Studio');
      refreshAll();
      setStatusMessage('Memory item invalidated and archived.');
    } catch (err: any) {
      setStatusMessage(`Invalidation failed: ${err.message}`);
    }
  };

  // Rollback to prior version
  const handleRollback = async (itemId: string, targetVersion: number) => {
    try {
      const restored = await versioningManager.rollbackToVersion(itemId, targetVersion);
      if (restored) {
        refreshAll();
        setStatusMessage(`Rolled back item to version ${targetVersion} successfully.`);
      }
    } catch (err: any) {
      setStatusMessage(`Rollback failed: ${err.message}`);
    }
  };

  // Resolve Dispute
  const handleResolveDispute = async (disputeId: string, resolution: 'keep_existing' | 'adopt_incoming' | 'merge_both') => {
    try {
      await conflictDetector.resolveDispute(disputeId, resolution);
      refreshAll();
      setStatusMessage(`Dispute ${disputeId} resolved using strategy "${resolution}".`);
    } catch (err: any) {
      setStatusMessage(`Resolution failed: ${err.message}`);
    }
  };

  // Add Item
  const handleAddItem = async () => {
    if (!newKey.trim() || !newContent.trim()) return;
    try {
      await memoryEngine.store(newKey.trim(), newContent.trim(), newTier, newImportance);
      setShowAddModal(false);
      setNewKey('');
      setNewContent('');
      refreshAll();
      setStatusMessage('New memory item persisted.');
    } catch (err: any) {
      setStatusMessage(`Failed storing item: ${err.message}`);
    }
  };

  // Backup & Restore
  const handleCreateBackup = () => {
    const backup = backupSync.createBackup();
    setBackupJson(JSON.stringify(backup, null, 2));
    setStatusMessage(`Backup created (${backup.totalItems} items, SHA-256: ${backup.checksumSha256.slice(0, 16)}...).`);
  };

  const handleRestoreBackup = async () => {
    try {
      const parsed: MemoryBackupPayload = JSON.parse(backupJson);
      await backupSync.restoreBackup(parsed);
      refreshAll();
      setStatusMessage(`Successfully restored ${parsed.totalItems} memory items from backup.`);
    } catch (err: any) {
      setStatusMessage(`Restore failed: ${err.message}`);
    }
  };

  // Filtered memory items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (selectedTier !== 'all' && item.tier !== selectedTier) return false;
      if (statusFilter !== 'all' && item.verificationStatus !== statusFilter) return false;
      return true;
    });
  }, [items, selectedTier, statusFilter]);

  // Epistemic badge color
  const getEpistemicBadge = (status: MemoryVerificationStatus) => {
    switch (status) {
      case 'VERIFIED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800">VERIFIED</span>;
      case 'SOURCE_SUPPORTED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-sky-500/15 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-600/30 dark:border-sky-800">SOURCE-SUPPORTED</span>;
      case 'USER_PROVIDED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-600/30 dark:border-amber-800">USER-PROVIDED</span>;
      case 'INFERRED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-500/15 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-600/30 dark:border-purple-800">INFERRED</span>;
      case 'CONFLICTING':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-600/30 dark:border-rose-800 font-semibold animate-pulse">CONFLICTING</span>;
      case 'OUTDATED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-stone-300/75 dark:bg-stone-800 text-stone-600 dark:text-stone-400 border border-stone-400/50 dark:border-stone-700 line-through">OUTDATED</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-stone-300/75 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-400/50 dark:border-stone-700">UNVERIFIED</span>;
    }
  };

  const getTierBadge = (tier: MemoryTier) => {
    const tierColors: Record<MemoryTier, string> = {
      working: 'bg-stone-300/75 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border-stone-400/50 dark:border-stone-700',
      short_term: 'bg-indigo-500/15 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-600/30 dark:border-indigo-800',
      long_term: 'bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-600/30 dark:border-blue-800',
      episodic: 'bg-teal-500/15 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-600/30 dark:border-teal-800',
      semantic: 'bg-violet-500/15 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 border-violet-600/30 dark:border-violet-800',
      user_provided: 'bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-600/30 dark:border-amber-800',
      research_derived: 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800',
    };
    return (
      <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono border ${tierColors[tier] || 'bg-stone-300/75 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border-stone-400/50 dark:border-stone-700'}`}>
        {tier}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">Layer 05: Memory & Controlled Self-Learning</h1>
                <span className="px-2 py-0.5 bg-stone-200 dark:bg-[#181818] text-stone-800 dark:text-stone-200 text-xs font-semibold rounded border border-stone-400/50 dark:border-stone-700">Phase 5</span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Multi-tier persistent memory with controlled 9-stage self-learning, non-silent conflict exposure, and zero model-weight tampering.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center px-3 py-1.5 bg-stone-200 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-xs space-x-2">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <span className="font-medium text-stone-800 dark:text-stone-200">{isOnline ? 'Online Synced' : 'Offline Queue'}</span>
            </div>
            <button
              onClick={() => {
                backupSync.setOnline(!isOnline);
                setIsOnline(!isOnline);
              }}
              className="p-2 bg-stone-200 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-lg border border-stone-400/50 dark:border-stone-700 text-xs flex items-center space-x-1"
              title="Toggle Online/Offline State"
            >
              {isOnline ? <Wifi className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> : <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-400" />}
            </button>
            <button
              onClick={refreshAll}
              className="p-2 bg-stone-200 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-lg border border-stone-400/50 dark:border-stone-700"
              title="Refresh Engine State"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Notification */}
        {statusMessage && (
          <div className="mt-4 p-3 bg-stone-200 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100 flex items-center justify-between">
            <span className="font-mono">{statusMessage}</span>
            <button onClick={() => setStatusMessage(null)} className="text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 ml-2">×</button>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-5 pt-5 border-t border-stone-400/50 dark:border-stone-800 text-xs">
          <div className="p-3 bg-stone-200 dark:bg-[#141414] rounded-lg border border-stone-400/50 dark:border-stone-800">
            <span className="text-stone-600 dark:text-stone-400 block text-[11px]">Total Memory Items</span>
            <span className="text-lg font-bold text-stone-900 dark:text-stone-100">{items.length}</span>
          </div>
          <div className="p-3 bg-stone-200 dark:bg-[#141414] rounded-lg border border-stone-400/50 dark:border-stone-800">
            <span className="text-stone-600 dark:text-stone-400 block text-[11px]">Learned Concepts</span>
            <span className="text-lg font-bold text-stone-900 dark:text-stone-100">{concepts.length}</span>
          </div>
          <div className="p-3 bg-stone-200 dark:bg-[#141414] rounded-lg border border-stone-400/50 dark:border-stone-800">
            <span className="text-stone-600 dark:text-stone-400 block text-[11px]">Active Disputes</span>
            <span className={`text-lg font-bold ${disputes.length > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-stone-900 dark:text-stone-100'}`}>{disputes.length}</span>
          </div>
          <div className="p-3 bg-stone-200 dark:bg-[#141414] rounded-lg border border-stone-400/50 dark:border-stone-800">
            <span className="text-stone-600 dark:text-stone-400 block text-[11px]">Gated Proposals</span>
            <span className={`text-lg font-bold ${gatedProposals.length > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-stone-900 dark:text-stone-100'}`}>{gatedProposals.length}</span>
          </div>
          <div className="p-3 bg-stone-200 dark:bg-[#141414] rounded-lg border border-stone-400/50 dark:border-stone-800">
            <span className="text-stone-600 dark:text-stone-400 block text-[11px]">Verified Facts</span>
            <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{items.filter(i => i.verificationStatus === 'VERIFIED').length}</span>
          </div>
          <div className="p-3 bg-stone-200 dark:bg-[#141414] rounded-lg border border-stone-400/50 dark:border-stone-800">
            <span className="text-stone-600 dark:text-stone-400 block text-[11px]">Neural Weight Tampering</span>
            <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">0 (Forbidden)</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-6 border-b border-stone-400/50 dark:border-stone-800 pb-2">
          {[
            { id: 'self_learning', label: 'Controlled Self-Learning Pipeline', icon: <Sparkles className="w-4 h-4" /> },
            { id: 'explorer', label: 'Multi-Tier Memory Stores', icon: <Database className="w-4 h-4" /> },
            { id: 'retrieval', label: 'Hybrid Neural & Lexical Retrieval', icon: <Search className="w-4 h-4" /> },
            { id: 'conflicts', label: `Disputes & Conflicts (${disputes.length})`, icon: <AlertTriangle className="w-4 h-4" /> },
            { id: 'concepts', label: 'Learned Concepts Ontology', icon: <Network className="w-4 h-4" /> },
            { id: 'governance', label: 'Versioning, Retention & Migration', icon: <History className="w-4 h-4" /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as StudioTab)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                  : 'bg-stone-200 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border border-stone-400/40 dark:border-stone-700 hover:bg-stone-300 dark:hover:bg-stone-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: CONTROLLED SELF-LEARNING PIPELINE */}
      {activeTab === 'self_learning' && (
        <div className="space-y-6">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <span>Controlled 9-Stage Self-Learning State Machine</span>
                </h2>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  RESEARCH → EXTRACT → CROSS-CHECK → VERIFY → EVALUATE → LEARN/ASSIMILATE → STORE → INDEX → UPDATE KNOWLEDGE
                </p>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-stone-600 dark:text-stone-400 font-medium">Load Preset:</span>
                <button
                  onClick={() => loadPreset('scientific')}
                  className="px-2.5 py-1 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 rounded border border-stone-400/50 dark:border-stone-700"
                >
                  Standard Safe Fact
                </button>
                <button
                  onClick={() => loadPreset('sensitive_security')}
                  className="px-2.5 py-1 bg-rose-500/15 dark:bg-rose-950/60 hover:bg-rose-500/25 text-rose-800 dark:text-rose-300 rounded border border-rose-600/30 dark:border-rose-800"
                >
                  Security Critical (Triggers Gate)
                </button>
                <button
                  onClick={() => loadPreset('financial')}
                  className="px-2.5 py-1 bg-amber-500/15 dark:bg-amber-950/60 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 rounded border border-amber-600/30 dark:border-amber-800"
                >
                  Financial Wire Policy
                </button>
                <button
                  onClick={() => loadPreset('contradiction')}
                  className="px-2.5 py-1 bg-purple-500/15 dark:bg-purple-950/60 hover:bg-purple-500/25 text-purple-800 dark:text-purple-300 rounded border border-purple-600/30 dark:border-purple-800"
                >
                  Contradictory Claim
                </button>
              </div>
            </div>

            {/* Input Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Topic Designation</label>
                <input
                  type="text"
                  value={learningTopic}
                  onChange={e => setLearningTopic(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs"
                  placeholder="e.g., Sparse Attention Transformers"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Proposed Category</label>
                <input
                  type="text"
                  value={learningCategory}
                  onChange={e => setLearningCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs"
                  placeholder="e.g., Deep Learning Architecture"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Researched Proposition / Finding Body</label>
                <textarea
                  value={learningFinding}
                  onChange={e => setLearningFinding(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs"
                  placeholder="Enter the factual statement to verify and assimilate..."
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Source Title</label>
                <input
                  type="text"
                  value={learningSourceTitle}
                  onChange={e => setLearningSourceTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Source Tier</label>
                <select
                  value={learningSourceTier}
                  onChange={e => setLearningSourceTier(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg text-xs"
                >
                  <option value="Academic Peer-Reviewed Archive">Academic Peer-Reviewed Archive</option>
                  <option value="Official Technical Specification">Official Technical Specification</option>
                  <option value="Reputable Industry Publication">Reputable Industry Publication</option>
                  <option value="Secondary Source">Secondary Source</option>
                  <option value="Untrusted Web Source">Untrusted Web Source</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => handleExecuteLearning()}
                disabled={isExecutingLearning}
                className="px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 flex items-center space-x-2"
              >
                {isExecutingLearning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Execute 9-Stage Self-Learning Pipeline</span>
              </button>
            </div>
          </div>

          {/* Gated Proposals Section (if any) */}
          {gatedProposals.length > 0 && (
            <div className="bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/50 dark:border-amber-700 rounded-xl p-5 space-y-3">
              <div className="flex items-center space-x-2 text-amber-950 dark:text-amber-200 font-semibold text-sm">
                <Lock className="w-5 h-5 text-amber-700 dark:text-amber-400" />
                <span>Active Safety Gate: Pending Operator Authorization ({gatedProposals.length})</span>
              </div>
              <p className="text-xs text-amber-900 dark:text-amber-300">
                The Controlled Self-Learning engine intercepted sensitive, high-impact, or security-critical knowledge. These findings are blocked from trusted long-term memory until verified by an authorized operator.
              </p>

              <div className="space-y-2 pt-2">
                {gatedProposals.map(prop => (
                  <div key={prop.learningId} className="bg-stone-200/90 dark:bg-[#141414] p-3 rounded-lg border border-amber-500/40 dark:border-amber-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-stone-900 dark:text-stone-100">{prop.topic}</span>
                        <span className="px-1.5 py-0.5 bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 rounded font-semibold text-[10px]">
                          {prop.riskAssessment.category.toUpperCase()} [{prop.riskAssessment.level.toUpperCase()}]
                        </span>
                      </div>
                      <p className="text-stone-700 dark:text-stone-300 text-[11px] mt-1 line-clamp-1">{prop.auditTrail.split('\n')[1] || prop.topic}</p>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => handleApproveGated(prop.learningId)}
                        className="px-3 py-1.5 bg-emerald-700 dark:bg-emerald-600 hover:bg-emerald-800 dark:hover:bg-emerald-500 text-white rounded font-medium text-xs flex items-center space-x-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Authorize & Assimilate</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Latest Execution Report Visualizer */}
          {latestReport && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                    <span>Pipeline Execution Outcome:</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${
                      latestReport.finalStatus === 'assimilated'
                        ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : latestReport.finalStatus === 'gated_pending_permission'
                        ? 'bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                    }`}>
                      {latestReport.finalStatus}
                    </span>
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">Topic: {latestReport.topic} | ID: {latestReport.learningId}</p>
                </div>
                <div>{getEpistemicBadge(latestReport.assignedVerificationStatus)}</div>
              </div>

              {/* 9 Stage Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 text-xs">
                {latestReport.stages.map((stage, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border ${
                      stage.status === 'passed'
                        ? 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700'
                        : stage.status === 'pending_permission'
                        ? 'bg-amber-500/15 dark:bg-amber-950/40 border-amber-500/50 dark:border-amber-700'
                        : 'bg-rose-500/15 dark:bg-rose-950/40 border-rose-500/50 dark:border-rose-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-stone-900 dark:text-stone-100 text-[11px]">{idx + 1}. {stage.stage}</span>
                      {stage.status === 'passed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      ) : stage.status === 'pending_permission' ? (
                        <Lock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
                      )}
                    </div>
                    <p className="text-stone-700 dark:text-stone-300 text-[11px] leading-relaxed">{stage.message}</p>
                  </div>
                ))}
              </div>

              {/* Audit Trail */}
              <div className="pt-2">
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 block mb-1">Cryptographic Audit Trail</span>
                <pre className="p-3 bg-[#111111] border border-stone-800 text-stone-100 rounded-lg text-[11px] font-mono whitespace-pre-wrap">
                  {latestReport.auditTrail}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MULTI-TIER MEMORY STORES */}
      {activeTab === 'explorer' && (
        <div className="space-y-4">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-stone-600 dark:text-stone-400 font-medium">Filter Tier:</span>
                {['all', 'working', 'short_term', 'long_term', 'episodic', 'semantic', 'user_provided', 'research_derived'].map(t => (
                  <button
                    key={t}
                    onClick={() => setSelectedTier(t)}
                    className={`px-2.5 py-1 rounded text-xs transition-colors ${
                      selectedTier === t
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                        : 'bg-stone-300/75 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border border-stone-400/40 dark:border-stone-700 hover:bg-stone-300 dark:hover:bg-stone-800'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-2">
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value="all">All Verification Statuses</option>
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="SOURCE_SUPPORTED">SOURCE-SUPPORTED</option>
                  <option value="USER_PROVIDED">USER-PROVIDED</option>
                  <option value="INFERRED">INFERRED</option>
                  <option value="CONFLICTING">CONFLICTING</option>
                  <option value="OUTDATED">OUTDATED</option>
                </select>

                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg text-xs font-semibold flex items-center space-x-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Store Item</span>
                </button>
              </div>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto rounded-lg border border-stone-300 dark:border-stone-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-300 dark:border-stone-800 text-stone-700 dark:text-stone-300 bg-stone-300/75 dark:bg-[#111111]">
                    <th className="p-3">Key / ID</th>
                    <th className="p-3">Tier</th>
                    <th className="p-3">Epistemic Status</th>
                    <th className="p-3">Confidence</th>
                    <th className="p-3">Importance</th>
                    <th className="p-3">Version</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
                  {filteredItems.map(item => (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      className={`hover:bg-stone-300/45 dark:hover:bg-[#1c1c1c] cursor-pointer transition-colors ${
                        selectedItem?.id === item.id ? 'bg-stone-300/60 dark:bg-[#181818] font-medium' : ''
                      }`}
                    >
                      <td className="p-3">
                        <div className="font-mono text-stone-900 dark:text-stone-100 font-medium">{item.key}</div>
                        <div className="text-stone-600 dark:text-stone-400 text-[11px] line-clamp-1">{item.content}</div>
                      </td>
                      <td className="p-3">{getTierBadge(item.tier)}</td>
                      <td className="p-3">{getEpistemicBadge(item.verificationStatus)}</td>
                      <td className="p-3 font-mono text-stone-800 dark:text-stone-200">{(item.confidenceScore * 100).toFixed(0)}%</td>
                      <td className="p-3 font-mono text-stone-800 dark:text-stone-200">{(item.importanceScore * 100).toFixed(0)}%</td>
                      <td className="p-3 font-mono text-stone-600 dark:text-stone-400">v{item.version}</td>
                      <td className="p-3 text-right space-x-1" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => handleFeedback(item.id, 'positive')}
                          className="p-1 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 rounded"
                          title="Positive Reinforcement"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleFeedback(item.id, 'negative')}
                          className="p-1 text-rose-700 dark:text-rose-400 hover:bg-rose-500/15 rounded"
                          title="Negative Penalty"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedItem(item);
                            setCorrectionContent(item.content);
                            setShowCorrectionModal(true);
                          }}
                          className="p-1 text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800 rounded"
                          title="Apply Explicit Correction"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-stone-600 dark:text-stone-400">
                        No memory items match the selected tier or verification filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Item Inspector Drawer */}
          {selectedItem && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-stone-900 dark:text-stone-100 text-sm">{selectedItem.key}</span>
                  {getTierBadge(selectedItem.tier)}
                  {getEpistemicBadge(selectedItem.verificationStatus)}
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setCorrectionContent(selectedItem.content);
                      setShowCorrectionModal(true);
                    }}
                    className="px-2.5 py-1 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded text-xs font-medium"
                  >
                    Submit Correction
                  </button>
                  <button
                    onClick={() => handleInvalidate(selectedItem.id)}
                    className="px-2.5 py-1 bg-rose-500/15 dark:bg-rose-950/60 hover:bg-rose-500/25 border border-rose-600/30 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded text-xs font-medium"
                  >
                    Invalidate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <span className="font-semibold text-stone-800 dark:text-stone-200 block">Content Payload</span>
                  <p className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 leading-relaxed font-sans">
                    {selectedItem.content}
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="font-semibold text-stone-800 dark:text-stone-200 block">Provenance & Cryptographic Metadata</span>
                  <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 space-y-1 font-mono text-[11px] text-stone-800 dark:text-stone-200">
                    <div>Source Type: <span className="font-bold">{selectedItem.provenance.sourceType}</span></div>
                    <div>Source Ref: <span className="text-stone-600 dark:text-stone-400">{selectedItem.provenance.sourceRef}</span></div>
                    {selectedItem.provenance.sourceTitle && <div>Source Title: {selectedItem.provenance.sourceTitle}</div>}
                    <div>Author / Agent: {selectedItem.provenance.authorOrAgentId}</div>
                    <div className="truncate">SHA-256: {selectedItem.provenance.contentHashSha256}</div>
                    <div>Created: {new Date(selectedItem.createdAt).toLocaleTimeString()}</div>
                  </div>
                </div>
              </div>

              {/* Version History & Rollback */}
              {versioningManager.getVersionHistory(selectedItem.id).length > 0 && (
                <div className="pt-2 border-t border-stone-300 dark:border-stone-800 text-xs">
                  <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-2">Version Snapshots & Atomic Rollback</span>
                  <div className="flex flex-wrap gap-2">
                    {versioningManager.getVersionHistory(selectedItem.id).map(snap => (
                      <div key={snap.version} className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700 flex items-center space-x-2 text-[11px]">
                        <span className="font-bold font-mono text-stone-900 dark:text-stone-100">v{snap.version}</span>
                        <span className="text-stone-600 dark:text-stone-400">{snap.changeNote}</span>
                        {snap.version !== selectedItem.version && (
                          <button
                            onClick={() => handleRollback(selectedItem.id, snap.version)}
                            className="px-2 py-0.5 bg-stone-300 dark:bg-stone-800 hover:bg-stone-400/60 dark:hover:bg-stone-700 text-stone-900 dark:text-stone-100 rounded text-[10px]"
                          >
                            Rollback
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HYBRID RETRIEVAL CONSOLE */}
      {activeTab === 'retrieval' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Search className="w-5 h-5 text-stone-700 dark:text-stone-300" />
              <span>Hybrid Lexical BM25 + Dense Neural Vector Retrieval</span>
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Combines inverted keyword token matches with Phase 2 Deep Neural cosine embedding similarities, recency decay, and importance weighting.
            </p>
          </div>

          <div className="space-y-3 pt-2 text-xs">
            <div className="flex flex-col md:flex-row gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  handleSearch(e.target.value);
                }}
                className="flex-1 px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs"
                placeholder="Query memory (e.g. 'sparse attention', 'GPT-2 architecture', 'user tone preference')..."
              />
              <button
                onClick={() => handleSearch(searchQuery)}
                className="px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 flex items-center justify-center space-x-1"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </div>

            {/* Slider */}
            <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-stone-600 dark:text-stone-400" />
                <span className="font-semibold text-stone-900 dark:text-stone-100">Lexical vs. Semantic Balance:</span>
                <span className="font-mono text-stone-700 dark:text-stone-300">
                  {((1 - semanticWeight) * 100).toFixed(0)}% Keyword BM25 / {(semanticWeight * 100).toFixed(0)}% Dense Vector
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={semanticWeight}
                onChange={e => {
                  const val = parseFloat(e.target.value);
                  setSemanticWeight(val);
                  handleSearch(searchQuery, val);
                }}
                className="w-48 accent-stone-900 dark:accent-stone-100 cursor-pointer"
              />
            </div>
          </div>

          {/* Results List */}
          <div className="space-y-2 pt-2">
            {searchResults.map((res, idx) => (
              <div key={idx} className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold font-mono text-stone-900 dark:text-stone-100">{res.item.key}</span>
                    {getTierBadge(res.item.tier)}
                    {getEpistemicBadge(res.item.verificationStatus)}
                  </div>
                  <div className="flex items-center space-x-3 font-mono text-[11px] text-stone-700 dark:text-stone-300">
                    <span>Rank Score: <strong>{(res.combinedScore * 100).toFixed(1)}%</strong></span>
                    <span>Lexical: {(res.keywordScore * 100).toFixed(0)}%</span>
                    <span>Semantic: {(res.semanticScore * 100).toFixed(0)}%</span>
                    <span>Recency: {(res.recencyScore * 100).toFixed(0)}%</span>
                  </div>
                </div>
                <p className="text-stone-800 dark:text-stone-200 leading-relaxed font-sans">{res.matchedSnippet}</p>
              </div>
            ))}
            {searchQuery && searchResults.length === 0 && !isSearching && (
              <p className="text-center p-6 text-stone-600 dark:text-stone-400 text-xs">No matching memory items found for query.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: DISPUTES & NON-SILENT CONFLICTS */}
      {activeTab === 'conflicts' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-rose-700 dark:text-rose-400" />
              <span>Non-Silent Contradictions & Conflict Adjudication</span>
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Strict Epistemic Mandate: Opposing or contradictory statements are NEVER silently overwritten or discarded.
              They are exposed side-by-side with full source citations.
            </p>
          </div>

          <div className="space-y-3 pt-2 text-xs">
            {disputes.map(dispute => (
              <div key={dispute.disputeId} className="p-4 bg-rose-500/15 dark:bg-rose-950/35 border border-rose-500/40 dark:border-rose-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-rose-900 dark:text-rose-200 uppercase text-[11px]">Conflict Type: {dispute.conflictType.replace(/_/g, ' ')}</span>
                    <span className="px-1.5 py-0.5 bg-rose-500/20 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 rounded font-mono text-[10px]">{dispute.disputeId}</span>
                  </div>
                  <span className="text-stone-600 dark:text-stone-400 font-mono text-[11px]">{dispute.status.toUpperCase()}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-stone-200/90 dark:bg-[#181818] rounded-lg border border-rose-500/30 dark:border-rose-800 space-y-1">
                    <span className="font-semibold text-stone-800 dark:text-stone-200 block text-[11px]">Existing Memory State</span>
                    <p className="text-stone-900 dark:text-stone-100 leading-relaxed font-sans">{dispute.existingContent}</p>
                  </div>
                  <div className="p-3 bg-stone-200/90 dark:bg-[#181818] rounded-lg border border-rose-500/30 dark:border-rose-800 space-y-1">
                    <span className="font-semibold text-stone-800 dark:text-stone-200 block text-[11px]">Incoming Researched Claim</span>
                    <p className="text-stone-900 dark:text-stone-100 leading-relaxed font-sans">{dispute.incomingContent}</p>
                  </div>
                </div>

                {dispute.status === 'open' && (
                  <div className="flex items-center justify-end space-x-2 pt-1">
                    <button
                      onClick={() => handleResolveDispute(dispute.disputeId, 'keep_existing')}
                      className="px-3 py-1.5 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-900 dark:text-stone-100 border border-stone-400/50 dark:border-stone-700 rounded font-medium text-xs"
                    >
                      Keep Existing Fact
                    </button>
                    <button
                      onClick={() => handleResolveDispute(dispute.disputeId, 'adopt_incoming')}
                      className="px-3 py-1.5 bg-rose-700 dark:bg-rose-600 hover:bg-rose-800 dark:hover:bg-rose-500 text-white rounded font-medium text-xs"
                    >
                      Adopt Incoming Claim
                    </button>
                    <button
                      onClick={() => handleResolveDispute(dispute.disputeId, 'merge_both')}
                      className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded font-medium text-xs"
                    >
                      Merge Both Perspectives
                    </button>
                  </div>
                )}
              </div>
            ))}

            {disputes.length === 0 && (
              <div className="p-8 text-center text-stone-600 dark:text-stone-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
                <span>No active contradictions. All memory stores are corroborated and consistent.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: LEARNED CONCEPTS ONTOLOGY */}
      {activeTab === 'concepts' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Network className="w-5 h-5 text-stone-700 dark:text-stone-300" />
              <span>Learned Concept Ontology & Proposition Graph</span>
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Structured representation of conceptual definitions, relational dependencies (is_a, depends_on, corroborates), and risk tiers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
            {concepts.map(concept => (
              <div key={concept.id} className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 dark:text-stone-100 text-sm">{concept.name}</span>
                  {getEpistemicBadge(concept.verificationStatus)}
                </div>
                <span className="px-2 py-0.5 bg-stone-300 dark:bg-stone-800 text-stone-800 dark:text-stone-200 rounded font-medium text-[10px] inline-block">
                  {concept.category}
                </span>
                <p className="text-stone-800 dark:text-stone-200 leading-relaxed font-sans">{concept.definition}</p>

                {/* Concept Relations */}
                {concept.relatedConcepts.length > 0 && (
                  <div className="pt-2 border-t border-stone-400/40 dark:border-stone-700">
                    <span className="font-semibold text-stone-700 dark:text-stone-300 block text-[11px] mb-1">Relations:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {concept.relatedConcepts.map((rel, rIdx) => (
                        <span key={rIdx} className="px-2 py-0.5 bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 rounded text-[10px] text-stone-800 dark:text-stone-200">
                          {rel.relationType} → <strong>{rel.targetConceptName}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: GOVERNANCE, VERSIONING & MIGRATION */}
      {activeTab === 'governance' && (
        <div className="space-y-6">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                <History className="w-5 h-5 text-stone-700 dark:text-stone-300" />
                <span>Memory Retention & Forget Policies</span>
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Configurable retention windows, TTL-based pruning, and privacy-compliant forget execution.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Working Memory TTL</span>
                <span className="text-stone-600 dark:text-stone-400">1 Hour (3,600,000 ms)</span>
              </div>
              <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Short-Term Memory TTL</span>
                <span className="text-stone-600 dark:text-stone-400">24 Hours (86,400,000 ms)</span>
              </div>
              <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Preserved Protected Tags</span>
                <span className="text-stone-600 dark:text-stone-400 font-mono text-[11px]">pinned, critical, core, system</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={async () => {
                  const report = await retentionManager.applyRetentionPolicy(retentionManager.getPolicy());
                  refreshAll();
                  setStatusMessage(`Retention policy executed. Pruned ${report.forgottenCount} expired items.`);
                }}
                className="px-3 py-2 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg text-xs font-semibold flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Run Retention Pruning Now</span>
              </button>
            </div>
          </div>

          {/* Backup, Restore & Migration */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                <Database className="w-5 h-5 text-stone-700 dark:text-stone-300" />
                <span>Portable Backup & Schema Migration (v1.0.0 → v5.0.0)</span>
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Export and import complete memory state with cryptographic SHA-256 integrity verification.
              </p>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={handleCreateBackup}
                className="px-3 py-2 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg text-xs font-semibold flex items-center space-x-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Generate Cryptographic Backup Payload</span>
              </button>
              <button
                onClick={handleRestoreBackup}
                disabled={!backupJson}
                className="px-3 py-2 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg text-xs font-semibold disabled:opacity-50 flex items-center space-x-1"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Restore From JSON</span>
              </button>
            </div>

            {backupJson && (
              <textarea
                value={backupJson}
                onChange={e => setBackupJson(e.target.value)}
                rows={6}
                className="w-full p-3 bg-[#111111] border border-stone-800 text-stone-100 rounded-lg font-mono text-[11px]"
              />
            )}
          </div>
        </div>
      )}

      {/* STORE ITEM MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl max-w-lg w-full p-6 shadow-xl space-y-4 text-xs">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Store Memory Item (Phase 5 API)</h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Key</label>
                <input
                  type="text"
                  value={newKey}
                  onChange={e => setNewKey(e.target.value)}
                  placeholder="e.g. pref:editor_theme"
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Tier</label>
                <select
                  value={newTier}
                  onChange={e => setNewTier(e.target.value as MemoryTier)}
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg text-xs"
                >
                  <option value="long_term">long_term</option>
                  <option value="working">working</option>
                  <option value="short_term">short_term</option>
                  <option value="episodic">episodic</option>
                  <option value="semantic">semantic</option>
                  <option value="user_provided">user_provided</option>
                  <option value="research_derived">research_derived</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Content</label>
                <textarea
                  value={newContent}
                  onChange={e => setNewContent(e.target.value)}
                  rows={3}
                  placeholder="Enter memory statement..."
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Importance: {(newImportance * 100).toFixed(0)}%</label>
                <input
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  value={newImportance}
                  onChange={e => setNewImportance(parseFloat(e.target.value))}
                  className="w-full accent-stone-900 dark:accent-stone-100 cursor-pointer"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => BackNavigationManager.getInstance().requestBack('modal:memory_add_item')}
                className="px-3 py-1.5 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 rounded-lg font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleAddItem}
                className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg font-semibold"
              >
                Store Memory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CORRECTION MODAL */}
      {showCorrectionModal && selectedItem && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl max-w-lg w-full p-6 shadow-xl space-y-4 text-xs">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Apply Explicit Correction to {selectedItem.key}</h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Previous Statement</label>
                <p className="p-2.5 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300 line-through text-[11px]">
                  {selectedItem.content}
                </p>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Corrected Statement</label>
                <textarea
                  value={correctionContent}
                  onChange={e => setCorrectionContent(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-800 dark:text-stone-200">Correction Reason</label>
                <input
                  type="text"
                  value={correctionReason}
                  onChange={e => setCorrectionReason(e.target.value)}
                  placeholder="e.g. Obsolete fact superseded by new primary source"
                  className="w-full px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => BackNavigationManager.getInstance().requestBack('modal:memory_correction')}
                className="px-3 py-1.5 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 rounded-lg font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyCorrection}
                className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg font-semibold"
              >
                Apply Correction & Snapshot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
