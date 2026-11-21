/**
 * Documentation Viewer for ARCHITECTURE.md
 */

import React from 'react';
import { BookOpen, Layers, Shield, RefreshCw, Cpu, Bot } from 'lucide-react';

export const DocViewer: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Card */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-2xs">
        <div className="flex items-center space-x-3 border-b border-stone-300 dark:border-stone-800 pb-4 mb-5">
          <div className="w-10 h-10 rounded-lg bg-stone-900 dark:bg-[#181818] border border-stone-700 text-white flex items-center justify-center font-semibold text-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              M2 Intelligence AI — Foundation Architecture Specification
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Version 1.0.0-foundation · Canonical Layer Map, Boundaries & Extension Contracts
            </p>
          </div>
        </div>

        <div className="space-y-6 text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Shield className="w-4 h-4 text-stone-700 dark:text-stone-300" />
              <span>1. Architectural Principles & Isolation Boundaries</span>
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-300">
              M2 Intelligence AI is architected as an independent, standalone, self-contained intelligence runtime.
              It adheres to strict foundational principles:
            </p>
            <ul className="list-disc pl-5 text-xs text-stone-700 dark:text-stone-300 space-y-1.5">
              <li>
                <strong>Clean Separation of Concerns:</strong> Distinct boundaries isolate UI, Intelligence, Execution, Storage/Knowledge, Governance, and Lifecycle Management.
              </li>
              <li>
                <strong>Dependency Inversion:</strong> Engines communicate strictly through abstract contracts (<code className="font-mono bg-stone-300/70 dark:bg-[#181818] px-1 py-0.5 rounded text-stone-900 dark:text-stone-200">IEngine</code> and layer interfaces) registered in the <code className="font-mono bg-stone-300/70 dark:bg-[#181818] px-1 py-0.5 rounded text-stone-900 dark:text-stone-200">EngineRegistry</code>.
              </li>
              <li>
                <strong>Zero Duplicate Modules:</strong> Exactly one canonical implementation per foundation layer.
              </li>
              <li>
                <strong>Universal SemVer & Compatibility:</strong> Every engine declares versioning, supported API versions, and dependencies.
              </li>
              <li>
                <strong>Controlled Upgrade Lifecycle:</strong> Mandatory pre-flight verification, atomic snapshot, stepwise migration, post-verification, and automated rollback.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 pt-4 border-t border-stone-300 dark:border-stone-800">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Layers className="w-4 h-4 text-stone-700 dark:text-stone-300" />
              <span>2. The 17 Foundation Layers Map</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-1">Tier 1: Core Intelligence</span>
                <p className="text-stone-700 dark:text-stone-300">01. AI Core (Prompt routing & token accounting)</p>
                <p className="text-stone-700 dark:text-stone-300">02. Deep Neural Intelligence (Tensor & embeddings)</p>
                <p className="text-stone-700 dark:text-stone-300">03. Agent Engine (Autonomous ReAct planning)</p>
              </div>

              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-1">Tier 2: Memory & Knowledge</span>
                <p className="text-stone-700 dark:text-stone-300">04. Knowledge/Research Engine (RAG & vector indexing)</p>
                <p className="text-stone-700 dark:text-stone-300">05. Memory Engine (Working, short-term, long-term)</p>
              </div>

              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-1">Tier 3: Execution & Tooling</span>
                <p className="text-stone-700 dark:text-stone-300">06. Tool Engine (Declarative tool registry & sandbox)</p>
                <p className="text-stone-700 dark:text-stone-300">07. Developer/App Engineering Engine (AST & scaffolding)</p>
                <p className="text-stone-700 dark:text-stone-300">08. Build & Package Engine (Bundling & artifact hashing)</p>
                <p className="text-stone-700 dark:text-stone-300">09. Deployment Engine (Runtime targets & health)</p>
                <p className="text-stone-700 dark:text-stone-300">10. Automation Engine (Triggers & workflow DAGs)</p>
              </div>

              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-1">Tier 4: Governance & Integrity</span>
                <p className="text-stone-700 dark:text-stone-300">11. Permissions & Policy (RBAC/ABAC & safety checks)</p>
                <p className="text-stone-700 dark:text-stone-300">12. Verification & Testing (Contract invariants & harness)</p>
                <p className="text-stone-700 dark:text-stone-300">13. Error & Recovery (Circuit breaker & healing)</p>
              </div>

              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-1">Tier 5: Lifecycle & Upgrade</span>
                <p className="text-stone-700 dark:text-stone-300">14. Update/Upgrade Engine (Staged upgrade pipeline)</p>
                <p className="text-stone-700 dark:text-stone-300">15. Version & Migration Manager (Schema up/down)</p>
                <p className="text-stone-700 dark:text-stone-300">16. Backup/Restore/Rollback (Point-in-time recovery)</p>
              </div>

              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-1">Tier 6: Presentation Interface</span>
                <p className="text-stone-700 dark:text-stone-300">17. Chat UI Interface (Conversational interaction surface)</p>
              </div>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-2 pt-4 border-t border-stone-300 dark:border-stone-800">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-stone-700 dark:text-stone-300" />
              <span>3. Phase 2: Deep Neural Intelligence & AI Core Architecture</span>
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
              Phase 2 introduces the shared, model-agnostic deep neural intelligence substrate serving as the foundation for all subsequent M2 capabilities (Agents, Memory, Tools, Knowledge):
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80 space-y-1">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Neural Math & Attention Substrate</span>
                <p className="text-stone-700 dark:text-stone-300">• Deterministic subword/lexical tokenization with special tokens map.</p>
                <p className="text-stone-700 dark:text-stone-300">• Continuous vector embeddings (d=64) with L2 normalization.</p>
                <p className="text-stone-700 dark:text-stone-300">• Sinusoidal positional encoding coordinates (PE_(pos, 2i)).</p>
                <p className="text-stone-700 dark:text-stone-300">• 4-head scaled dot-product attention with autoregressive causal masking.</p>
                <p className="text-stone-700 dark:text-stone-300">• FFN with GELU activation and pre/post LayerNorm residual continuity.</p>
              </div>
              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80 space-y-1">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Inference, Adapters & Safety Governance</span>
                <p className="text-stone-700 dark:text-stone-300">• Calibrated confidence scoring with Shannon entropy H(P) in nats.</p>
                <p className="text-stone-700 dark:text-stone-300">• Dynamic context-window token budgeting (80% warning / 95% critical).</p>
                <p className="text-stone-700 dark:text-stone-300">• Model adapters: M2 Standalone Local (100% offline), Gemini, Custom Bridge.</p>
                <p className="text-stone-700 dark:text-stone-300">• Neural model SemVer compatibility registry & regression protection.</p>
                <p className="text-stone-700 dark:text-stone-300">• Strict safety invariant: autonomous self-training is permanently disabled.</p>
              </div>
            </div>
          </section>

          {/* Section 4: Phase 3 Agent Engine */}
          <section className="space-y-2 pt-4 border-t border-stone-300 dark:border-stone-800">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Bot className="w-4 h-4 text-stone-700 dark:text-stone-300" />
              <span>4. Phase 3: M2 Agent Engine & Controlled Lifecycle</span>
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
              Phase 3 establishes the modular Agent Engine (Layer 03) powered by the AI Core and Deep Neural Intelligence layers. It enforces a strictly governed, model-agnostic execution lifecycle with tamper-evident auditing and human authorization gates:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80 space-y-1">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Controlled 8-Stage Lifecycle Machine</span>
                <p className="text-stone-700 dark:text-stone-300">• <strong>UNDERSTAND:</strong> Lexical/neural intention parsing, domain classification, and ambiguity gating.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>CONTEXT:</strong> Multi-engine context assembler with strict token budget boundaries.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>PLAN:</strong> Declarative DAG step decomposition with preconditions and expected outcomes.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>PERMISSION:</strong> Safety barrier: critical/privileged actions halt for human tokens.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>EXECUTE:</strong> Coordinated tool invocation with timeout guards and pause/resume.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>VERIFY:</strong> Invariant acceptance criteria verification before declaring success.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>RESULT:</strong> Synthesized outcome generation and uncertainty boundary flags.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>AUDIT:</strong> Cryptographic SHA-256 hash-chained event records for tamper evidence.</p>
              </div>
              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80 space-y-1">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Governance, Safety & Extension Points</span>
                <p className="text-stone-700 dark:text-stone-300">• <strong>No Unrestricted Access:</strong> AI-generated plans remain proposals until authorized.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Safe Failure Recovery:</strong> Critical failures safely escalate to human intervention without autonomous loops.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Specialized Extension Registry:</strong> Role-based agents (Researcher, Software Engineer, Security Governance).</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Memory Handoff:</strong> Structured fact and decision bundles exported for Layers 04 & 05.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Deterministic Audit Chains:</strong> Verifiable SHA-256 hash chaining across all task states.</p>
              </div>
            </div>
          </section>

          {/* Section 5 */}
          <section className="space-y-2 pt-4 border-t border-stone-300 dark:border-stone-800">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <BookOpen className="w-4 h-4 text-stone-700 dark:text-stone-300" />
              <span>5. Phase 4: Knowledge & Research Engine Architecture</span>
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
              Phase 4 implements the model-agnostic, 11-stage autonomous research lifecycle, connecting Layer 04 with Phase 2 Neural Intelligence and Phase 3 Agent planning:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80 space-y-1">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">The 11-Stage Research Lifecycle</span>
                <p className="text-stone-700 dark:text-stone-300">• <strong>REQUEST & DISCOVERY:</strong> Multi-source search abstraction querying local, academic, and web providers.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>RETRIEVE & EXTRACT:</strong> Authorized connector with robots.txt, rate limits, and paywall barriers.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>INDEX & ANALYZE:</strong> Hybrid BM25 lexical + dense vector semantic embeddings (Phase 2 bridge).</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>CROSS-CHECK & VERIFY:</strong> Fact extraction, multi-source corroboration, and non-silent contradiction detection.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>STORE, RAG & CITE:</strong> Knowledge graph relations, offline TTL cache, and SHA-256 provenance citations.</p>
              </div>
              <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80 space-y-1">
                <span className="font-semibold text-stone-900 dark:text-stone-100 block">Epistemic Guarantees & Non-Silent Conflicts</span>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Epistemic Badges:</strong> Strictly distinguishes VERIFIED, SOURCE-SUPPORTED, USER-PROVIDED, AI-GENERATED, and UNVERIFIED claims.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Non-Silent Contradictions:</strong> Conflicting data (e.g. numeric discrepancies) are exposed with full citations, never silently resolved.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Offline First:</strong> Synchronizable local cache queue with TTL expiration and network awareness.</p>
                <p className="text-stone-700 dark:text-stone-300">• <strong>Immutable Versioning:</strong> Cryptographic document snapshot diffing and atomic rollback.</p>
              </div>
            </div>
          </section>

          {/* Section 6 */}
          <section className="space-y-2 pt-4 border-t border-stone-300 dark:border-stone-800">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <RefreshCw className="w-4 h-4 text-stone-700 dark:text-stone-300" />
              <span>6. Controlled Update & Rollback Protocol</span>
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
              Whenever the M2 Intelligence AI application undergoes an upgrade or component update, the system executes the atomic 5-stage lifecycle:
            </p>
            <div className="p-3.5 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700/80 text-xs font-mono text-stone-800 dark:text-stone-200 space-y-1">
              <p>Target Version Identified</p>
              <p>  ↳ [1] Pre-Flight Compatibility Verification (Layer 15 & 11)</p>
              <p>  ↳ [2] Atomic Pre-Upgrade State Snapshot (Layer 16: SHA256 Checksum)</p>
              <p>  ↳ [3] Schema & Data Migration Pipeline (Layer 15: Reversible Transforms)</p>
              <p>  ↳ [4] Post-Migration Invariant & Health Verification (Layer 12)</p>
              <p>       ↳ If Passed: Finalize and Mark Active</p>
              <p>       ↳ If Failed: Trigger Automatic Rollback (Layer 16: Zero Data Lost)</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
