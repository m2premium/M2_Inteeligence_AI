/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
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
import { VisualizationStudio } from './components/VisualizationStudio.js';
import { ApiStudio } from './components/ApiStudio.js';
import { NavigationDrawer } from './components/NavigationDrawer.js';
import { JarvisHUDOverlay } from './components/JarvisHUDOverlay.js';
import { ConversationStore } from './core/chat/ConversationStore.js';
import { Loader2, AlertCircle, Menu, ArrowLeft } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('visualization');
  const [isBootstrapped, setIsBootstrapped] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [engines, setEngines] = useState<readonly IEngine[]>([]);
  const [isFooterVisible, setIsFooterVisible] = useState(false);
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);
  const [currentConvId, setCurrentConvId] = useState<string>(() => {
    return ConversationStore.getInstance().getActiveConversation().id;
  });

  // Keep current conversation id in sync
  useEffect(() => {
    const convStore = ConversationStore.getInstance();
    const unsub = convStore.subscribe(() => {
      setCurrentConvId(convStore.getActiveConversation().id);
    });
    return () => unsub();
  }, []);

  // Global keyboard shortcut: Ctrl+B or Cmd+B toggles navigation drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsNavDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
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
  }, []);

  if (bootstrapError) {
    return (
      <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4">
        <div className="bg-white border border-rose-200 rounded-xl p-6 max-w-md w-full shadow-sm">
          <div className="flex items-center space-x-2 text-rose-700 mb-2">
            <AlertCircle className="w-5 h-5" />
            <h2 className="text-base font-semibold">M2 Bootstrap Failure</h2>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">{bootstrapError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 w-full py-2 bg-stone-900 text-white text-xs font-semibold rounded-lg hover:bg-stone-800 transition-colors"
          >
            Retry Bootstrap
          </button>
        </div>
      </div>
    );
  }

  if (!isBootstrapped) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-4 text-stone-700">
        <div className="w-10 h-10 rounded-lg bg-stone-900 text-white flex items-center justify-center font-semibold text-sm mb-3">
          M2
        </div>
        <div className="flex items-center space-x-2 text-xs font-medium text-stone-600">
          <Loader2 className="w-4 h-4 animate-spin text-stone-900" />
          <span>Bootstrapping 17 Foundation Layers in Dependency Order...</span>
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
    <div className="h-screen w-screen overflow-hidden theme-jarvis jarvis-hud-grid bg-[var(--theme-bg,#020713)] text-[var(--theme-text,#e0f7fa)] flex flex-col font-sans antialiased relative selection:bg-cyan-500/30 selection:text-cyan-200 pointer-events-auto">
      {/* Stark Industries J.A.R.V.I.S. Holographic Full-Body HUD System (Chat Screen Only) */}
      {activeTab === 'chat' && (
        <JarvisHUDOverlay
          systemHealthy={engines.length >= 17}
          activeEnginesCount={engines.length}
        />
      )}

      {/* Universal Foundation Header */}
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        systemHealthy={engines.length >= 17}
        coreVersion={registry.getCoreVersion()}
        activeEnginesCount={engines.length}
        isFooterVisible={isFooterVisible}
        onToggleFooter={() => setIsFooterVisible((prev) => !prev)}
        onOpenNav={() => setIsNavDrawerOpen(true)}
      />

      {/* Main Content Area: Independent Sibling Views */}
      <main
        className={`flex-1 w-full min-h-0 relative z-10 pointer-events-auto flex flex-col ${
          activeTab === 'visualization'
            ? 'h-full overflow-hidden p-0'
            : 'max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 overflow-y-auto'
        }`}
      >
        {/* Workspace Back Button Banner for all Secondary Studios */}
        {activeTab !== 'visualization' && activeTab !== 'chat' && (
          <div className="mb-4 flex items-center justify-between bg-white dark:bg-stone-900 px-3.5 py-2.5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs">
            <button
              onClick={() => setActiveTab('visualization')}
              id="btn-workspace-back-to-charts"
              className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 transition text-xs font-semibold cursor-pointer shadow-xs group"
              title="Return to Analysis and Charts Workspace"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
              <span>Back to Analysis & Charts Workspace</span>
            </button>
            <span className="text-xs font-mono text-stone-500 dark:text-stone-400 capitalize">
              {activeTab.replace(/_/g, ' ')} Studio
            </span>
          </div>
        )}

        {activeTab === 'chat' && chatEngine && (
          <ChatInterface
            chatEngine={chatEngine}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onOpenNav={() => setIsNavDrawerOpen(true)}
          />
        )}

        {activeTab === 'orchestrator' && orchestratorEngine && (
          <OrchestrationStudio orchestrator={orchestratorEngine} />
        )}

        {activeTab === 'optimization' && (
          <OptimizationStudio optimizationEngine={optimizationEngine} />
        )}

        {activeTab === 'visualization' && visEngine && (
          <VisualizationStudio
            visualizationEngine={visEngine}
          />
        )}

        {activeTab === 'api_engine' && universalApiEngine && (
          <ApiStudio apiEngine={universalApiEngine} />
        )}

        {activeTab === 'agent' && agentEngine && (
          <AgentStudio agentEngine={agentEngine} />
        )}

        {activeTab === 'knowledge' && knowledgeEngine && (
          <KnowledgeStudio knowledgeEngine={knowledgeEngine} />
        )}

        {activeTab === 'memory' && memoryEngine && (
          <MemoryStudio memoryEngine={memoryEngine} />
        )}

        {activeTab === 'tool' && toolEngine && (
          <ToolStudio toolEngine={toolEngine} onOpenNav={() => setIsNavDrawerOpen(true)} />
        )}

        {activeTab === 'developer' && devEngine && (
          <DeveloperStudio developerEngine={devEngine} />
        )}

        {activeTab === 'build' && buildEngine && (
          <BuildStudio buildEngine={buildEngine} />
        )}

        {activeTab === 'deployment' && (
          <DeploymentStudio onOpenNav={() => setIsNavDrawerOpen(true)} />
        )}

        {activeTab === 'error_recovery' && (
          <ErrorRecoveryStudio />
        )}

        {activeTab === 'neural' && aiCore && neuralEngine && (
          <NeuralStudio aiCore={aiCore} neuralEngine={neuralEngine} />
        )}

        {activeTab === 'architecture' && (
          <ArchitectureMatrix engines={engines} />
        )}

        {activeTab === 'verification' && verificationEngine && (
          <VerificationPanel
            registry={registry}
            verificationEngine={verificationEngine}
          />
        )}

        {activeTab === 'upgrade' && updateEngine && migrationManager && backupEngine && (
          <UpgradeSimulator
            updateEngine={updateEngine}
            migrationManager={migrationManager}
            backupEngine={backupEngine}
          />
        )}

        {activeTab === 'backup' && backupEngine && (
          <BackupRestoreStudio backupEngine={backupEngine} />
        )}

        {activeTab === 'docs' && <DocViewer />}
      </main>

      {/* Subtle Foundation System Footer (Hidden on Charts screen) */}
      {activeTab !== 'visualization' && (
        isFooterVisible ? (
          <footer id="m2-system-footer" className="border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 py-3 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-400 gap-2">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-stone-600 dark:text-stone-300">M2 Intelligence AI</span>
                <span>·</span>
                <span>22 Standalone Foundation Layers</span>
                <span>·</span>
                <span>Zero-Data-Loss Controlled Upgrade Architecture</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px]">
                  EngineRegistry Status: ACTIVE · SemVer 1.0.0 · SHA256 Invariant Guards
                </span>
                <button
                  onClick={() => setIsFooterVisible(false)}
                  className="text-[10px] text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 underline cursor-pointer"
                >
                  Hide
                </button>
              </div>
            </div>
          </footer>
        ) : (
          <div className="fixed bottom-2 right-4 z-20 print:hidden">
            <button
              id="show-footer-touch-trigger"
              onClick={() => setIsFooterVisible(true)}
              className="px-2.5 py-1 bg-white/90 dark:bg-stone-900/90 backdrop-blur-xs border border-stone-200/80 dark:border-stone-800 rounded-full text-[10px] font-medium text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 shadow-xs hover:shadow-sm transition flex items-center gap-1.5 cursor-pointer"
              title="Touch to reveal system footer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Show Footer</span>
            </button>
          </div>
        )
      )}

      {/* Universal Global Navigation Drawer */}
      <NavigationDrawer
        isOpen={isNavDrawerOpen}
        onClose={() => setIsNavDrawerOpen(false)}
        onNewChat={() => {
          const convStore = ConversationStore.getInstance();
          convStore.createConversation('New Conversation');
          chatEngine?.clearConversation();
          setActiveTab('chat');
          setIsNavDrawerOpen(false);
        }}
        onSelectConversation={(convId) => {
          const convStore = ConversationStore.getInstance();
          const conv = convStore.selectConversation(convId);
          if (conv && chatEngine && typeof (chatEngine as any).loadConversation === 'function') {
            (chatEngine as any).loadConversation(conv.messages);
          }
          setActiveTab('chat');
          setIsNavDrawerOpen(false);
        }}
        currentConversationId={currentConvId}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setIsNavDrawerOpen(false);
        }}
      />
    </div>
  );
}
