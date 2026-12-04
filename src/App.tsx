/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { bootstrapM2System } from './core/bootstrap.js';
import { EngineRegistry } from './core/registry/EngineRegistry.js';
import type { IEngine } from './core/contracts/engine.js';
import type {
  IAgentEngine,
  IAICoreEngine,
  IBackupRestoreRollbackEngine,
  IChatUIEngine,
  IDeepNeuralIntelligenceEngine,
  IKnowledgeResearchEngine,
  IMemoryEngine,
  IToolEngine,
  IDeveloperAppEngineeringEngine,
  IBuildPackageEngine,
  IUpdateUpgradeEngine,
  IVerificationTestingEngine,
  IVersionMigrationManager,
  IVisualizationEngine,
  IUniversalAPIEngine,
  ICoreOrchestrationEngine,
} from './core/contracts/layers.js';
import type { IOptimizationEngine } from './core/contracts/optimization.js';
import { Header, type ActiveTab } from './components/Header.js';
import { ChatInterface } from './components/ChatInterface.js';
import { OrchestrationStudio } from './components/OrchestrationStudio.js';
import { OptimizationStudio } from './components/OptimizationStudio.js';
import { ArchitectureMatrix } from './components/ArchitectureMatrix.js';
import { VerificationPanel } from './components/VerificationPanel.js';
import { UpgradeSimulator } from './components/UpgradeSimulator.js';
import { DocViewer } from './components/DocViewer.js';
import { NeuralStudio } from './components/NeuralStudio.js';
import { AgentStudio } from './components/AgentStudio.js';
import { KnowledgeStudio } from './components/KnowledgeStudio.js';
import { MemoryStudio } from './components/MemoryStudio.js';
import { ToolStudio } from './components/ToolStudio.js';
import { DeveloperStudio } from './components/DeveloperStudio.js';
import { BuildStudio } from './components/BuildStudio.js';
import { DeploymentStudio } from './components/DeploymentStudio.js';
import { ErrorRecoveryStudio } from './components/ErrorRecoveryStudio.js';
import { BackupRestoreStudio } from './components/BackupRestoreStudio.js';
import { ApiStudio } from './components/ApiStudio.js';
import { NavigationDrawer } from './components/NavigationDrawer.js';
import { ConversationStore } from './core/chat/ConversationStore.js';
import { CloudSyncManager } from './core/sync/CloudSyncManager.js';
import { MasterAuthClient, type MasterAuthState } from './core/security/MasterAuthClient.js';
import { AuthClient, type AuthClientState } from './core/auth/AuthClient.js';
import { AuthGateScreen } from './components/auth/AuthGateScreen.js';
import { M2MasterGate } from './components/security/M2MasterGate.js';
import { SupportCenterPanel } from './components/SupportCenterPanel.js';
import { BackNavigationManager } from './core/navigation/BackNavigationManager.js';
import { BackSafetyDialog } from './components/navigation/BackSafetyDialog.js';
import { Loader2, AlertCircle } from 'lucide-react';

export default function App() {
  const navManager = BackNavigationManager.getInstance();
  const mainScrollRef = useRef<HTMLElement>(null);
  const [activeTab, setActiveTabState] = useState<ActiveTab>('chat');
  const activeTabRef = useRef<ActiveTab>(activeTab);
  activeTabRef.current = activeTab;

  const [isBootstrapped, setIsBootstrapped] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [engines, setEngines] = useState<readonly IEngine[]>([]);
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isVoiceModeOpen, setIsVoiceModeOpen] = useState(false);
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const [currentConvId, setCurrentConvId] = useState<string>(() => {
    return ConversationStore.getInstance().getActiveConversation().id;
  });
  const [masterAuth, setMasterAuth] = useState<MasterAuthState>(() =>
    MasterAuthClient.getInstance().getState()
  );
  const [authState, setAuthState] = useState<AuthClientState>(() =>
    AuthClient.getInstance().getState()
  );

  // Restore scroll position whenever module tab changes
  useEffect(() => {
    const savedTop = navManager.getScroll(`module:${activeTab}`);
    const frame = requestAnimationFrame(() => {
      if (mainScrollRef.current) {
        mainScrollRef.current.scrollTop = savedTop;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab, navManager]);

  const navigateToTab = useCallback(
    (nextTab: ActiveTab, options?: { resetToRoot?: boolean }) => {
      const prevTab = activeTabRef.current;
      if (mainScrollRef.current && prevTab !== 'chat') {
        navManager.saveScroll(`module:${prevTab}`, mainScrollRef.current.scrollTop);
      }

      if (options?.resetToRoot && nextTab === 'chat') {
        navManager.clearRoutesMatching((r) => r.tier === 'module' || r.tier === 'tab' || r.tier === 'subview');
        setActiveTabState('chat');
        return;
      }

      if (prevTab === nextTab) return;

      setActiveTabState(nextTab);

      if (nextTab === 'chat') {
        navManager.clearRoutesMatching((r) => r.tier === 'module' || r.tier === 'tab' || r.tier === 'subview');
        return;
      }

      navManager.pushRoute({
        id: `module:${nextTab}`,
        tier: 'module',
        label: `Module · ${nextTab}`,
        onBack: () => {
          if (mainScrollRef.current) {
            navManager.saveScroll(`module:${nextTab}`, mainScrollRef.current.scrollTop);
          }
          setActiveTabState(prevTab);
        },
        onForward: () => {
          setActiveTabState(nextTab);
        },
      });
    },
    [navManager]
  );

  const handleUniversalBack = useCallback(() => {
    const handled = navManager.requestBack();
    if (!handled && activeTabRef.current !== 'chat') {
      setActiveTabState('chat');
    }
  }, [navManager]);

  // Verify entry authentication session immediately on startup before exposing app UI
  useEffect(() => {
    const authClient = AuthClient.getInstance();
    const unsubAuth = authClient.subscribe(setAuthState);
    void authClient.initialize();
    return () => unsubAuth();
  }, []);

  const isGateCleared = authState.authenticated;
  const [gateVisible, setGateVisible] = useState(false);

  useEffect(() => {
    if (!authState.loading && !isGateCleared) {
      setGateVisible(true);
      navManager.resetAll();
    }
  }, [authState.loading, isGateCleared, navManager]);

  // Initialize multi-device cloud chat synchronization & M2 Master Brain Gate status ONLY after authentication
  useEffect(() => {
    if (!isGateCleared) return;
    CloudSyncManager.getInstance().initialize();
    const client = MasterAuthClient.getInstance();
    client.refreshStatus();
    return client.subscribe(setMasterAuth);
  }, [isGateCleared]);

  // Keep current conversation id in sync
  useEffect(() => {
    if (!isGateCleared) return;
    const convStore = ConversationStore.getInstance();
    const syncActive = () => {
      const active = convStore.getActiveConversation();
      setCurrentConvId((prev) => (prev === active.id ? prev : active.id));
    };
    syncActive();
    const unsub = convStore.subscribe(syncActive);
    return () => unsub();
  }, [isGateCleared]);

  // Global keyboard shortcut: Ctrl+B or Cmd+B toggles navigation drawer (only when authenticated)
  useEffect(() => {
    if (!isGateCleared) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsNavDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGateCleared]);

  useEffect(() => {
    if (!isGateCleared) return;
    let mounted = true;

    async function initSystem() {
      try {
        const result = await bootstrapM2System();
        if (!mounted) return;

        if (result.success) {
          const registry = EngineRegistry.getInstance();
          setEngines(registry.getAllEngines());
          setIsBootstrapped(true);
        } else {
          setBootstrapError(result.error || 'Failed to bootstrap M2 foundation engines.');
        }
      } catch (err) {
        if (!mounted) return;
        setBootstrapError(err instanceof Error ? err.message : String(err));
      }
    }

    initSystem();

    return () => {
      mounted = false;
    };
  }, [isGateCleared]);

  if (authState.loading) {
    return (
      <div className="min-h-screen w-screen bg-[radial-gradient(circle_at_top,#fafbfc_0%,#eff2f6_52%,#e5e9f0_100%)] flex flex-col items-center justify-center p-4 text-stone-800">
        <div className="w-11 h-11 rounded-2xl bg-[#1c1c1e] text-white flex items-center justify-center font-black text-sm shadow-md mb-3">
          M2
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
          <Loader2 className="w-4 h-4 animate-spin text-stone-800" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  if (!isGateCleared || gateVisible) {
    return (
      <>
        <AuthGateScreen
          onAuthenticated={() => {
            navManager.resetAll();
            setGateVisible(false);
            setIsNavDrawerOpen(false);
            setActiveTabState('chat');
          }}
        />
        <BackSafetyDialog />
      </>
    );
  }

  if (bootstrapError) {
    return (
      <div className="min-h-screen bg-stone-200 dark:bg-[#111111] flex items-center justify-center p-4">
        <div className="bg-stone-300/75 dark:bg-[#181818] border border-rose-500/40 dark:border-rose-800 rounded-xl p-6 max-w-md w-full shadow-sm">
          <div className="flex items-center space-x-2 text-rose-700 dark:text-rose-400 mb-2">
            <AlertCircle className="w-5 h-5" />
            <h2 className="text-base font-semibold">M2 Bootstrap Failure</h2>
          </div>
          <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">{bootstrapError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 w-full py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold rounded-lg hover:opacity-90 transition-colors"
          >
            Retry Bootstrap
          </button>
        </div>
      </div>
    );
  }

  if (!isBootstrapped) {
    return (
      <div className="min-h-screen bg-stone-200 dark:bg-[#111111] flex flex-col items-center justify-center p-4 text-stone-800 dark:text-stone-200">
        <div className="w-10 h-10 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-semibold text-sm mb-3">
          M2
        </div>
        <div className="flex items-center space-x-2 text-xs font-medium text-stone-700 dark:text-stone-300">
          <Loader2 className="w-4 h-4 animate-spin text-stone-900 dark:text-stone-100" />
          <span>Loading M2 Intelligence AI...</span>
        </div>
      </div>
    );
  }

  const registry = EngineRegistry.getInstance();
  const aiCore = registry.getEngine<IAICoreEngine>('ai_core');
  const neuralEngine = registry.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');
  const agentEngine = registry.getEngine<IAgentEngine>('agent_engine');
  const knowledgeEngine = registry.getEngine<IKnowledgeResearchEngine>('knowledge_research');
  const memoryEngine = registry.getEngine<IMemoryEngine>('memory_engine');
  const toolEngine = registry.getEngine<IToolEngine>('tool_engine');
  const devEngine = registry.getEngine<IDeveloperAppEngineeringEngine>('developer_app_engineering');
  const buildEngine = registry.getEngine<IBuildPackageEngine>('build_package');
  const chatEngine = registry.getEngine<IChatUIEngine>('chat_ui_interface');
  const verificationEngine = registry.getEngine<IVerificationTestingEngine>('verification_testing');
  const updateEngine = registry.getEngine<IUpdateUpgradeEngine>('update_upgrade');
  const migrationManager = registry.getEngine<IVersionMigrationManager>('version_migration');
  const backupEngine = registry.getEngine<IBackupRestoreRollbackEngine>('backup_restore_rollback');
  const visEngine = registry.getEngine<IVisualizationEngine>('visualization_engine');
  const universalApiEngine = registry.getEngine<IUniversalAPIEngine>('universal_api_engine');
  const orchestratorEngine = registry.getEngine<ICoreOrchestrationEngine>('core_orchestrator');
  const optimizationEngine = registry.getEngine<IOptimizationEngine>('optimization_engine');

  return (
    <div
      className={`m2-app-shell h-screen w-screen overflow-hidden text-stone-900 dark:text-stone-100 flex flex-col font-sans antialiased relative pointer-events-auto ${
        activeTab === 'chat' ? 'bg-white dark:bg-[#212121]' : 'bg-stone-200 dark:bg-[#111111]'
      }`}
    >
      {/* Unified Top Navigation Bar */}
      <Header
        activeTab={activeTab}
        onSelectTab={navigateToTab}
        onBackStep={handleUniversalBack}
        systemHealthy={engines.length >= 17}
        coreVersion={registry.getCoreVersion()}
        activeEnginesCount={engines.length}
        onOpenNav={() => setIsNavDrawerOpen(true)}
        autoSpeak={autoSpeak}
        onToggleAutoSpeak={() => setAutoSpeak((prev) => !prev)}
        onOpenVoiceMode={() => setIsVoiceModeOpen(true)}
        onClearChat={async () => {
          if (chatEngine && typeof (chatEngine as any).clearConversation === 'function') {
            await (chatEngine as any).clearConversation();
          }
          ConversationStore.getInstance().updateActiveMessages([]);
        }}
      />

      {/* Main Content Area: Independent Sibling Views */}
      <main
        ref={mainScrollRef}
        className={`flex-1 w-full min-h-0 relative z-10 pointer-events-auto flex flex-col ${
          activeTab === 'chat'
            ? 'h-full overflow-hidden p-0'
            : 'overflow-y-auto'
        }`}
      >
        <div
          className={
            activeTab === 'chat'
              ? 'flex-1 w-full h-full min-h-0 flex flex-col'
              : 'w-full max-w-7xl mx-auto p-3 sm:p-5 lg:p-6'
          }
        >

        {activeTab === 'chat' && chatEngine && (
          <ChatInterface
            chatEngine={chatEngine}
            activeTab={activeTab}
            onTabChange={navigateToTab}
            onOpenNav={() => setIsNavDrawerOpen(true)}
            autoSpeak={autoSpeak}
            isVoiceModeOpen={isVoiceModeOpen}
            onOpenVoiceMode={() => setIsVoiceModeOpen(true)}
            onCloseVoiceMode={() => setIsVoiceModeOpen(false)}
            externalNotesOpen={isNotesModalOpen}
            onOpenNotes={() => setIsNotesModalOpen(true)}
            onCloseNotes={() => setIsNotesModalOpen(false)}
          />
        )}

        {activeTab === 'support' && (
          <SupportCenterPanel onBackToChat={handleUniversalBack} />
        )}

        {activeTab !== 'chat' && activeTab !== 'support' && !masterAuth.authorized && (
          <M2MasterGate
            contextLabel="M2 Intelligence Core Brain & Architecture Studios"
            onBackToChat={handleUniversalBack}
          />
        )}

        {activeTab === 'orchestrator' && masterAuth.authorized && orchestratorEngine && (
          <OrchestrationStudio orchestrator={orchestratorEngine} />
        )}

        {activeTab === 'optimization' && masterAuth.authorized && (
          <OptimizationStudio optimizationEngine={optimizationEngine} />
        )}

        {activeTab === 'api_engine' && masterAuth.authorized && universalApiEngine && (
          <ApiStudio apiEngine={universalApiEngine} />
        )}

        {activeTab === 'agent' && masterAuth.authorized && agentEngine && (
          <AgentStudio agentEngine={agentEngine} />
        )}

        {activeTab === 'knowledge' && masterAuth.authorized && knowledgeEngine && (
          <KnowledgeStudio knowledgeEngine={knowledgeEngine} />
        )}

        {activeTab === 'memory' && masterAuth.authorized && memoryEngine && (
          <MemoryStudio memoryEngine={memoryEngine} />
        )}

        {activeTab === 'tool' && masterAuth.authorized && toolEngine && (
          <ToolStudio toolEngine={toolEngine} onOpenNav={() => setIsNavDrawerOpen(true)} />
        )}

        {activeTab === 'developer' && masterAuth.authorized && devEngine && (
          <DeveloperStudio developerEngine={devEngine} />
        )}

        {activeTab === 'build' && masterAuth.authorized && buildEngine && (
          <BuildStudio buildEngine={buildEngine} />
        )}

        {activeTab === 'deployment' && masterAuth.authorized && (
          <DeploymentStudio onOpenNav={() => setIsNavDrawerOpen(true)} />
        )}

        {activeTab === 'error_recovery' && masterAuth.authorized && (
          <ErrorRecoveryStudio />
        )}

        {activeTab === 'neural' && masterAuth.authorized && aiCore && neuralEngine && (
          <NeuralStudio aiCore={aiCore} neuralEngine={neuralEngine} />
        )}

        {activeTab === 'architecture' && masterAuth.authorized && (
          <ArchitectureMatrix engines={engines} />
        )}

        {activeTab === 'verification' && masterAuth.authorized && verificationEngine && (
          <VerificationPanel
            registry={registry}
            verificationEngine={verificationEngine}
          />
        )}

        {activeTab === 'upgrade' && masterAuth.authorized && updateEngine && migrationManager && backupEngine && (
          <UpgradeSimulator
            updateEngine={updateEngine}
            migrationManager={migrationManager}
            backupEngine={backupEngine}
          />
        )}

        {activeTab === 'backup' && masterAuth.authorized && backupEngine && (
          <BackupRestoreStudio backupEngine={backupEngine} />
        )}

        {activeTab === 'docs' && masterAuth.authorized && <DocViewer />}
        </div>
      </main>

      {/* Universal Global Navigation Drawer */}
      <NavigationDrawer
        isOpen={isNavDrawerOpen}
        onClose={() => setIsNavDrawerOpen(false)}
        onNewChat={() => {
          const convStore = ConversationStore.getInstance();
          convStore.createConversation('New Conversation');
          chatEngine?.clearConversation();
          navigateToTab('chat', { resetToRoot: true });
          setIsNavDrawerOpen(false);
        }}
        onOpenNotes={() => {
          navigateToTab('chat', { resetToRoot: true });
          setIsNavDrawerOpen(false);
          setIsNotesModalOpen(true);
        }}
        onSelectConversation={(convId) => {
          const convStore = ConversationStore.getInstance();
          const conv = convStore.selectConversation(convId);
          if (conv && chatEngine && typeof (chatEngine as any).loadConversation === 'function') {
            (chatEngine as any).loadConversation(conv.messages);
          }
          navigateToTab('chat', { resetToRoot: true });
          setIsNavDrawerOpen(false);
        }}
        currentConversationId={currentConvId}
        activeTab={activeTab}
        onTabChange={(tab) => {
          navigateToTab(tab);
          setIsNavDrawerOpen(false);
        }}
      />

      {/* Non-blocking Unsaved Changes & Critical Operation Confirmation Dialog */}
      <BackSafetyDialog />
    </div>
  );
}
