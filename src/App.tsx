/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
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
import { OfflineIndicator } from './components/OfflineIndicator.js';
import { NavigationDrawer } from './components/NavigationDrawer.js';
import { ConversationStore } from './core/chat/ConversationStore.js';
import { CloudSyncManager } from './core/sync/CloudSyncManager.js';
import { MasterAuthClient, type MasterAuthState } from './core/security/MasterAuthClient.js';
import { AuthClient, type AuthClientState } from './core/auth/AuthClient.js';
import { AuthGateScreen } from './components/auth/AuthGateScreen.js';
import { UniversalSplashScreen } from './components/splash/UniversalSplashScreen.js';
import { ACTIVE_M2_SPLASH_ID } from './components/splash/m2SplashRegistry.js';
import { BackNavigationManager } from './core/navigation/BackNavigationManager.js';
import { BackSafetyDialog } from './components/navigation/BackSafetyDialog.js';
import { useUiLocale } from './core/i18n/UiLocale.js';
import { Loader2, AlertCircle } from 'lucide-react';

// Lazy-loaded studios, panels & gates to keep the initial chat bundle fast
const OrchestrationStudio = lazy(() =>
  import('./components/OrchestrationStudio.js').then((m) => ({ default: m.OrchestrationStudio }))
);
const OptimizationStudio = lazy(() =>
  import('./components/OptimizationStudio.js').then((m) => ({ default: m.OptimizationStudio }))
);
const ArchitectureMatrix = lazy(() =>
  import('./components/ArchitectureMatrix.js').then((m) => ({ default: m.ArchitectureMatrix }))
);
const VerificationPanel = lazy(() =>
  import('./components/VerificationPanel.js').then((m) => ({ default: m.VerificationPanel }))
);
const UpgradeSimulator = lazy(() =>
  import('./components/UpgradeSimulator.js').then((m) => ({ default: m.UpgradeSimulator }))
);
const DocViewer = lazy(() =>
  import('./components/DocViewer.js').then((m) => ({ default: m.DocViewer }))
);
const NeuralStudio = lazy(() =>
  import('./components/NeuralStudio.js').then((m) => ({ default: m.NeuralStudio }))
);
const AgentStudio = lazy(() =>
  import('./components/AgentStudio.js').then((m) => ({ default: m.AgentStudio }))
);
const KnowledgeStudio = lazy(() =>
  import('./components/KnowledgeStudio.js').then((m) => ({ default: m.KnowledgeStudio }))
);
const MemoryStudio = lazy(() =>
  import('./components/MemoryStudio.js').then((m) => ({ default: m.MemoryStudio }))
);
const ToolStudio = lazy(() =>
  import('./components/ToolStudio.js').then((m) => ({ default: m.ToolStudio }))
);
const DeveloperStudio = lazy(() =>
  import('./components/DeveloperStudio.js').then((m) => ({ default: m.DeveloperStudio }))
);
const BuildStudio = lazy(() =>
  import('./components/BuildStudio.js').then((m) => ({ default: m.BuildStudio }))
);
const DeploymentStudio = lazy(() =>
  import('./components/DeploymentStudio.js').then((m) => ({ default: m.DeploymentStudio }))
);
const ErrorRecoveryStudio = lazy(() =>
  import('./components/ErrorRecoveryStudio.js').then((m) => ({ default: m.ErrorRecoveryStudio }))
);
const BackupRestoreStudio = lazy(() =>
  import('./components/BackupRestoreStudio.js').then((m) => ({ default: m.BackupRestoreStudio }))
);
const ApiStudio = lazy(() =>
  import('./components/ApiStudio.js').then((m) => ({ default: m.ApiStudio }))
);
const SupportCenterPanel = lazy(() =>
  import('./components/SupportCenterPanel.js').then((m) => ({ default: m.SupportCenterPanel }))
);
const M2MasterGate = lazy(() =>
  import('./components/security/M2MasterGate.js').then((m) => ({ default: m.M2MasterGate }))
);

function StudioLoadingFallback() {
  return (
    <div className="w-full min-h-[240px] flex flex-col items-center justify-center gap-2 text-stone-600 dark:text-stone-400">
      <Loader2 className="w-5 h-5 animate-spin text-stone-800 dark:text-stone-200" />
      <span className="text-xs font-medium">Loading view...</span>
    </div>
  );
}

const DESKTOP_NAV_QUERY = '(min-width: 1024px)';
const DESKTOP_NAV_CLOSED_KEY = 'm2_desktop_nav_closed_v1';

function detectDesktopViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia(DESKTOP_NAV_QUERY).matches;
  }
  return window.innerWidth >= 1024;
}

function readDesktopNavClosedPref(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(DESKTOP_NAV_CLOSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeDesktopNavClosedPref(closed: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DESKTOP_NAV_CLOSED_KEY, closed ? 'true' : 'false');
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export default function App() {
  useUiLocale();
  const navManager = BackNavigationManager.getInstance();
  const mainScrollRef = useRef<HTMLElement>(null);
  const [activeTab, setActiveTabState] = useState<ActiveTab>('chat');
  const activeTabRef = useRef<ActiveTab>(activeTab);
  activeTabRef.current = activeTab;

  const [isBootstrapped, setIsBootstrapped] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [engines, setEngines] = useState<readonly IEngine[]>([]);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(detectDesktopViewport);
  const isDesktopViewportRef = useRef<boolean>(isDesktopViewport);
  isDesktopViewportRef.current = isDesktopViewport;
  // Auto-open on big screens unless the user explicitly closed it
  const [isDesktopNavOpen, setIsDesktopNavOpen] = useState<boolean>(
    () => !readDesktopNavClosedPref()
  );
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);
  const isNavDrawerOpen = isDesktopViewport ? isDesktopNavOpen : isMobileNavOpen;
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isVoiceModeOpen, setIsVoiceModeOpen] = useState(false);
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const [currentConvId, setCurrentConvId] = useState<string>(() => {
    return ConversationStore.getInstance().getActiveConversation().id;
  });
  const [currentConvTitle, setCurrentConvTitle] = useState<string>(() => {
    return ConversationStore.getInstance().getActiveConversation().title;
  });
  const [isComposerCompact, setIsComposerCompact] = useState(false);
  const [masterAuth, setMasterAuth] = useState<MasterAuthState>(() =>
    MasterAuthClient.getInstance().getState()
  );
  const [authState, setAuthState] = useState<AuthClientState>(() =>
    AuthClient.getInstance().getState()
  );
  const [showExitHint, setShowExitHint] = useState(false);

  // Android/PWA-style double-back-to-exit protection on root screen
  useEffect(() => {
    let hintTimer: ReturnType<typeof setTimeout> | null = null;
    const disableGuard = navManager.enableRootExitGuard(() => {
      setShowExitHint(true);
      if (hintTimer) clearTimeout(hintTimer);
      hintTimer = setTimeout(() => setShowExitHint(false), 2100);
    });
    return () => {
      disableGuard();
      if (hintTimer) clearTimeout(hintTimer);
    };
  }, [navManager]);

  // Detect large screens (>= 1024px) so the left nav appears automatically unless the user closed it
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq =
      typeof window.matchMedia === 'function' ? window.matchMedia(DESKTOP_NAV_QUERY) : null;
    const syncViewport = (nextDesktop: boolean) => {
      const wasDesktop = isDesktopViewportRef.current;
      isDesktopViewportRef.current = nextDesktop;
      setIsDesktopViewport(nextDesktop);
      if (!wasDesktop && nextDesktop) {
        setIsMobileNavOpen(false);
        setIsDesktopNavOpen(!readDesktopNavClosedPref());
      }
    };
    const handleMediaChange = (e: MediaQueryListEvent) => syncViewport(e.matches);
    const handleResize = () => syncViewport(detectDesktopViewport());

    syncViewport(detectDesktopViewport());
    if (mq) {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleMediaChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(handleMediaChange);
      }
    }
    window.addEventListener('resize', handleResize);
    return () => {
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', handleMediaChange);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(handleMediaChange);
        }
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const toggleNavDrawer = useCallback(() => {
    if (isDesktopViewportRef.current) {
      setIsDesktopNavOpen((prev) => {
        const next = !prev;
        writeDesktopNavClosedPref(!next);
        return next;
      });
    } else {
      setIsMobileNavOpen((prev) => !prev);
    }
  }, []);

  const openNavDrawer = useCallback(() => {
    if (isDesktopViewportRef.current) {
      writeDesktopNavClosedPref(false);
      setIsDesktopNavOpen(true);
    } else {
      setIsMobileNavOpen(true);
    }
  }, []);

  const closeNavDrawer = useCallback(() => {
    if (isDesktopViewportRef.current) {
      writeDesktopNavClosedPref(true);
      setIsDesktopNavOpen(false);
    } else {
      setIsMobileNavOpen(false);
    }
  }, []);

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
  const [hasEnteredPortal, setHasEnteredPortal] = useState(false);

  useEffect(() => {
    if (!authState.loading && !isGateCleared) {
      setGateVisible(true);
      setHasEnteredPortal(false);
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

  // Keep current conversation id & title in sync
  useEffect(() => {
    if (!isGateCleared) return;
    const convStore = ConversationStore.getInstance();
    const syncActive = () => {
      const active = convStore.getActiveConversation();
      setCurrentConvId((prev) => (prev === active.id ? prev : active.id));
      setCurrentConvTitle((prev) => (prev === active.title ? prev : active.title));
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
        toggleNavDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGateCleared, toggleNavDrawer]);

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
      <div className="m2-auth-loading min-h-screen w-screen bg-[radial-gradient(circle_at_top,#fafbfc_0%,#eff2f6_52%,#e5e9f0_100%)] flex flex-col items-center justify-center p-4 text-stone-800">
        <div className="m2-auth-badge w-11 h-11 rounded-2xl bg-[#1c1c1e] text-white flex items-center justify-center font-black text-sm shadow-md mb-3">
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
    if (!hasEnteredPortal) {
      return (
        <>
          <UniversalSplashScreen
            appId={ACTIVE_M2_SPLASH_ID}
            onEnterPortal={() => setHasEnteredPortal(true)}
          />
          <BackSafetyDialog />
        </>
      );
    }

    return (
      <>
        <AuthGateScreen
          onBackToWelcome={() => setHasEnteredPortal(false)}
          onAuthenticated={() => {
            navManager.resetAll();
            setGateVisible(false);
            setHasEnteredPortal(true);
            setIsMobileNavOpen(false);
            setIsDesktopNavOpen(!readDesktopNavClosedPref());
            setActiveTabState('chat');
          }}
        />
        <BackSafetyDialog />
      </>
    );
  }

  if (bootstrapError) {
    return (
      <div className="m2-auth-loading min-h-screen bg-stone-200 dark:bg-[#111111] flex items-center justify-center p-4">
        <div className="m2-skin-modal bg-stone-300/75 dark:bg-[#181818] border border-rose-500/40 dark:border-rose-800 rounded-xl p-6 max-w-md w-full shadow-sm">
          <div className="flex items-center space-x-2 text-rose-700 dark:text-rose-400 mb-2">
            <AlertCircle className="w-5 h-5" />
            <h2 className="text-base font-semibold">M2 Bootstrap Failure</h2>
          </div>
          <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">{bootstrapError}</p>
          <button
            onClick={() => window.location.reload()}
            className="m2-skin-primary-btn mt-4 w-full py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold rounded-lg hover:opacity-90 transition-colors cursor-pointer"
          >
            Retry Bootstrap
          </button>
        </div>
      </div>
    );
  }

  if (!isBootstrapped) {
    return (
      <div className="m2-auth-loading min-h-screen bg-stone-200 dark:bg-[#111111] flex flex-col items-center justify-center p-4 text-stone-800 dark:text-stone-200">
        <div className="m2-auth-badge w-10 h-10 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-semibold text-sm mb-3">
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
      className={`m2-app-shell h-screen w-screen overflow-hidden text-stone-900 dark:text-stone-100 flex flex-row font-sans antialiased relative pointer-events-auto ${
        activeTab === 'chat' ? 'bg-white dark:bg-[#212121]' : 'bg-stone-200 dark:bg-[#111111]'
      }`}
    >
      {/* Universal Global Navigation (docked automatically on large screens, slide-over on mobile) */}
      <NavigationDrawer
        isOpen={isNavDrawerOpen}
        isDesktopDocked={isDesktopViewport}
        onClose={closeNavDrawer}
        onNewChat={() => {
          const convStore = ConversationStore.getInstance();
          convStore.createConversation('New Conversation');
          chatEngine?.clearConversation();
          navigateToTab('chat', { resetToRoot: true });
          if (!isDesktopViewport) setIsMobileNavOpen(false);
        }}
        onOpenNotes={() => {
          navigateToTab('chat', { resetToRoot: true });
          if (!isDesktopViewport) setIsMobileNavOpen(false);
          setIsNotesModalOpen(true);
        }}
        onSelectConversation={(convId) => {
          const convStore = ConversationStore.getInstance();
          const conv = convStore.selectConversation(convId);
          if (conv && chatEngine && typeof (chatEngine as any).loadConversation === 'function') {
            (chatEngine as any).loadConversation(conv.messages);
          }
          navigateToTab('chat', { resetToRoot: true });
          if (!isDesktopViewport) setIsMobileNavOpen(false);
        }}
        currentConversationId={currentConvId}
        activeTab={activeTab}
        onTabChange={(tab) => {
          navigateToTab(tab);
          if (!isDesktopViewport) setIsMobileNavOpen(false);
        }}
      />

      {/* Right Column: Top Header + Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Unified Top Navigation Bar */}
        <Header
          activeTab={activeTab}
          onSelectTab={navigateToTab}
          onBackStep={handleUniversalBack}
          systemHealthy={engines.length >= 17}
          coreVersion={registry.getCoreVersion()}
          activeEnginesCount={engines.length}
          onOpenNav={toggleNavDrawer}
          isNavOpen={isNavDrawerOpen}
          autoSpeak={autoSpeak}
          onToggleAutoSpeak={() => setAutoSpeak((prev) => !prev)}
          onOpenVoiceMode={() => setIsVoiceModeOpen(true)}
          titleOverride={activeTab === 'chat' && isComposerCompact ? currentConvTitle : null}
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
                : 'm2-secondary-workspace w-full max-w-7xl mx-auto p-3 sm:p-5 lg:p-6'
            }
          >

          {activeTab === 'chat' && chatEngine && (
            <ChatInterface
              chatEngine={chatEngine}
              activeTab={activeTab}
              onTabChange={navigateToTab}
              onOpenNav={openNavDrawer}
              autoSpeak={autoSpeak}
              isVoiceModeOpen={isVoiceModeOpen}
              onOpenVoiceMode={() => setIsVoiceModeOpen(true)}
              onCloseVoiceMode={() => setIsVoiceModeOpen(false)}
              externalNotesOpen={isNotesModalOpen}
              onOpenNotes={() => setIsNotesModalOpen(true)}
              onCloseNotes={() => setIsNotesModalOpen(false)}
              onComposerCompactChange={setIsComposerCompact}
            />
          )}

        {activeTab !== 'chat' && (
          <Suspense fallback={<StudioLoadingFallback />}>
            {activeTab === 'support' && (
              <SupportCenterPanel onBackToChat={handleUniversalBack} />
            )}

            {activeTab !== 'support' && !masterAuth.authorized && (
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
              <ToolStudio toolEngine={toolEngine} onOpenNav={openNavDrawer} />
            )}

            {activeTab === 'developer' && masterAuth.authorized && devEngine && (
              <DeveloperStudio developerEngine={devEngine} />
            )}

            {activeTab === 'build' && masterAuth.authorized && buildEngine && (
              <BuildStudio buildEngine={buildEngine} />
            )}

            {activeTab === 'deployment' && masterAuth.authorized && (
              <DeploymentStudio onOpenNav={openNavDrawer} />
            )}

            {activeTab === 'error_recovery' && masterAuth.authorized && (
              <ErrorRecoveryStudio />
            )}

            {activeTab === 'neural' && masterAuth.authorized && aiCore && neuralEngine && (
              <NeuralStudio aiCore={aiCore} neuralEngine={neuralEngine} />
            )}

            {activeTab === 'architecture' && masterAuth.authorized && (
              <ArchitectureMatrix engines={engines} onSelectTab={navigateToTab} />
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
          </Suspense>
        )}
          </div>
        </main>
      </div>

      {/* Non-blocking Unsaved Changes & Critical Operation Confirmation Dialog */}
      <BackSafetyDialog />

      {/* Live Offline Connectivity Notice */}
      <OfflineIndicator />

      {/* Mobile Double-Back-to-Exit Toast */}
      {showExitHint && (
        <div
          id="m2-double-back-exit-toast"
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[9998] px-4 py-2 rounded-full bg-stone-900/92 dark:bg-stone-100/95 text-white dark:text-stone-950 text-xs font-semibold shadow-xl pointer-events-none whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          Sake danna Back don fita
        </div>
      )}
    </div>
  );
}
