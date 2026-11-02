/**
 * Reusable Workflow Templates
 *
 * Includes the canonical Target Workflow:
 * "Analyze my app, repair it, build Android package, install it on my authorized device, and verify it."
 *
 * Orchestrating:
 * APP INTAKE
 * -> ANALYSIS
 * -> NEURAL REASONING
 * -> REPAIR
 * -> TEST
 * -> BUILD
 * -> PACKAGE
 * -> PERMISSION
 * -> DEPLOY
 * -> INSTALL
 * -> VERIFY
 * -> REPORT
 */

import type { WorkflowTemplate, WorkflowDefinition } from '../contracts/automation.js';

export const WORKFLOW_TEMPLATES: readonly WorkflowTemplate[] = [
  {
    id: 'tmpl-app-lifecycle-end-to-end',
    name: 'Autonomous App Intake, Repair, Build, Deploy & Verify',
    category: 'application_lifecycle',
    description:
      'Comprehensive 12-stage workflow that ingests an application, analyzes issues, applies neural reasoning, repairs code, executes test harness, builds and signs an Android APK, validates permissions, installs to target device, and verifies runtime health.',
    definition: {
      id: 'wf-app-lifecycle-e2e',
      name: 'Full App Repair, Build & Deploy Pipeline',
      description: 'Analyze my app, repair it, build Android package, install it on my authorized device, and verify it.',
      version: '1.0.0',
      schemaVersion: '2.0',
      trigger: 'natural_language',
      tags: ['android', 'developer', 'build', 'deployment', 'repair', 'verification'],
      rollbackStrategy: 'atomic',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      variables: {
        targetPlatform: 'android',
        targetDeviceId: 'android-pixel-local',
        autoRepair: true,
      },
      steps: [
        // 1. APP INTAKE
        {
          id: 'step-app-intake',
          name: 'App Intake & Workspace Ingestion',
          description: 'Load workspace files, AST tree, and dependencies',
          engineTarget: 'developer_engine',
          action: 'intake_app',
          riskLevel: 'low',
          timeoutMs: 15000,
          retryPolicy: { maxRetries: 2, backoffMs: 1000 },
        },
        // 2. ANALYSIS
        {
          id: 'step-analysis',
          name: 'Static Code & Vulnerability Analysis',
          description: 'Detect AST syntax errors, security flaws, and build breaks',
          engineTarget: 'developer_engine',
          action: 'analyze_app',
          dependsOn: ['step-app-intake'],
          riskLevel: 'low',
          timeoutMs: 20000,
          retryPolicy: { maxRetries: 1, backoffMs: 1000 },
        },
        // 3. NEURAL REASONING
        {
          id: 'step-neural-reasoning',
          name: 'Deep Neural Reasoning & Plan Synthesis',
          description: 'Formulate deterministic repair plan with neural intelligence',
          engineTarget: 'neural_engine',
          action: 'synthesize_plan',
          dependsOn: ['step-analysis'],
          riskLevel: 'low',
          timeoutMs: 20000,
        },
        // 4. REPAIR
        {
          id: 'step-repair',
          name: 'Automated Code & Syntax Repair',
          description: 'Apply targeted AST repairs to eliminate detected issues',
          engineTarget: 'developer_engine',
          action: 'repair_app',
          dependsOn: ['step-neural-reasoning'],
          riskLevel: 'medium',
          timeoutMs: 30000,
          compensatingAction: 'rollback_developer_snapshot',
        },
        // 5. TEST
        {
          id: 'step-test',
          name: 'Developer Test Harness Verification',
          description: 'Execute test suite and verify repair integrity',
          engineTarget: 'developer_engine',
          action: 'run_tests',
          dependsOn: ['step-repair'],
          riskLevel: 'low',
          timeoutMs: 25000,
          verificationProbe: {
            probeName: 'unit_tests_pass',
            expectedOutputKeys: ['testsPassed', 'status'],
          },
        },
        // 6. BUILD
        {
          id: 'step-build',
          name: 'Android Compilation & Asset Bundling',
          description: 'Compile application sources and generate intermediate binary',
          engineTarget: 'build_package',
          action: 'build_sources',
          dependsOn: ['step-test'],
          parameters: { targetPlatform: 'android', format: 'android_apk' },
          riskLevel: 'medium',
          timeoutMs: 40000,
        },
        // 7. PACKAGE & SIGN
        {
          id: 'step-package',
          name: 'Release Packaging & Keystore Signing',
          description: 'Package release APK and sign with cryptographically verified keystore',
          engineTarget: 'build_package',
          action: 'package_release',
          dependsOn: ['step-build'],
          parameters: { targetPlatform: 'android', format: 'android_apk' },
          riskLevel: 'high',
          timeoutMs: 45000,
          verificationProbe: {
            probeName: 'apk_signature_valid',
            expectedOutputKeys: ['artifactId', 'signingVerified'],
          },
        },
        // 8. PERMISSION CHECKPOINT
        {
          id: 'step-permission-gate',
          name: 'Installation Authorization Gate',
          description: 'Validate authorization and security policies for device installation',
          engineTarget: 'permissions_engine',
          action: 'authorize_deployment',
          dependsOn: ['step-package'],
          riskLevel: 'high',
          requiresApproval: true,
          timeoutMs: 60000,
        },
        // 9. DEPLOY TO TARGET
        {
          id: 'step-deploy-transport',
          name: 'Binary Transport & Device Staging',
          description: 'Stage signed release package on target Android device',
          engineTarget: 'deployment_engine',
          action: 'stage_binary',
          dependsOn: ['step-permission-gate'],
          inputMappings: {
            artifactId: '$ctx.steps.step-package.output.artifactId',
            targetDeviceId: '$ctx.inputs.targetDeviceId',
          },
          riskLevel: 'medium',
          timeoutMs: 30000,
          compensatingAction: 'cleanup_staging_files',
        },
        // 10. INSTALL
        {
          id: 'step-install',
          name: 'Device Package Installation',
          description: 'Install release package via target platform adapter',
          engineTarget: 'deployment_engine',
          action: 'install_package',
          dependsOn: ['step-deploy-transport'],
          inputMappings: {
            artifactId: '$ctx.steps.step-package.output.artifactId',
            targetDeviceId: '$ctx.inputs.targetDeviceId',
          },
          riskLevel: 'high',
          timeoutMs: 45000,
          compensatingAction: 'rollback_installed_version',
        },
        // 11. VERIFY
        {
          id: 'step-verify-health',
          name: 'Post-Install Runtime Health Verification',
          description: 'Run 5-probe runtime verification and sandbox integrity tests',
          engineTarget: 'deployment_engine',
          action: 'verify_health',
          dependsOn: ['step-install'],
          inputMappings: {
            targetDeviceId: '$ctx.inputs.targetDeviceId',
          },
          riskLevel: 'low',
          timeoutMs: 25000,
          verificationProbe: {
            probeName: 'health_verdict_healthy',
            expectedOutputKeys: ['healthy', 'verdict'],
          },
        },
        // 12. REPORT
        {
          id: 'step-report-summary',
          name: 'Workflow Completion & Lifecycle Summary',
          description: 'Record episodic memory and aggregate final deployment metrics',
          engineTarget: 'memory_engine',
          action: 'record_summary',
          dependsOn: ['step-verify-health'],
          riskLevel: 'low',
          timeoutMs: 15000,
        },
      ],
    },
  },
  {
    id: 'tmpl-research-memory-archive',
    name: 'Deep Autonomous Knowledge Research & Semantic Memory',
    category: 'research',
    description: 'Autonomous research pipeline that gathers multi-source documentation, applies neural synthesis, and indexes episodic memory.',
    definition: {
      id: 'wf-research-archive',
      name: 'Autonomous Knowledge Research & Memory Archive',
      description: 'Search documentation, synthesize with neural engine, and store in working memory.',
      version: '1.0.0',
      schemaVersion: '2.0',
      trigger: 'manual',
      tags: ['research', 'knowledge', 'memory', 'neural'],
      rollbackStrategy: 'none',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      steps: [
        {
          id: 'step-query-knowledge',
          name: 'Knowledge Engine Documentation Search',
          engineTarget: 'knowledge_engine',
          action: 'search_knowledge',
          riskLevel: 'low',
          timeoutMs: 20000,
        },
        {
          id: 'step-neural-synthesize',
          name: 'Deep Neural Synthesis',
          engineTarget: 'neural_engine',
          action: 'synthesize_research',
          dependsOn: ['step-query-knowledge'],
          riskLevel: 'low',
          timeoutMs: 25000,
        },
        {
          id: 'step-store-memory',
          name: 'Episodic Memory Archival',
          engineTarget: 'memory_engine',
          action: 'record_memory',
          dependsOn: ['step-neural-synthesize'],
          riskLevel: 'low',
          timeoutMs: 15000,
        },
      ],
    },
  },
  {
    id: 'tmpl-multiplatform-clean-build',
    name: 'Multi-Platform Clean Release CI/CD Pipeline',
    category: 'devops',
    description: 'Inspects developer AST, executes unit tests, builds Android and Web artifacts in parallel, signs packages, and registers releases.',
    definition: {
      id: 'wf-multiplatform-build',
      name: 'Multi-Platform Clean Build Pipeline',
      description: 'Automated parallel builds for Android and Web targets with cryptographic signature checks.',
      version: '1.0.0',
      schemaVersion: '2.0',
      trigger: 'event',
      tags: ['build', 'ci_cd', 'android', 'web'],
      rollbackStrategy: 'best_effort',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      steps: [
        {
          id: 'step-lint-test',
          name: 'Developer Code Validation',
          engineTarget: 'developer_engine',
          action: 'run_tests',
          riskLevel: 'low',
          timeoutMs: 25000,
        },
        {
          id: 'step-build-android',
          name: 'Build Android APK Package',
          engineTarget: 'build_package',
          action: 'build_sources',
          dependsOn: ['step-lint-test'],
          canRunInParallel: true,
          parameters: { targetPlatform: 'android', format: 'android_apk' },
          riskLevel: 'medium',
          timeoutMs: 40000,
        },
        {
          id: 'step-build-web',
          name: 'Build Web PWA Bundle',
          engineTarget: 'build_package',
          action: 'build_sources',
          dependsOn: ['step-lint-test'],
          canRunInParallel: true,
          parameters: { targetPlatform: 'web', format: 'web_pwa' },
          riskLevel: 'medium',
          timeoutMs: 30000,
        },
        {
          id: 'step-sign-android',
          name: 'Sign Android Package',
          engineTarget: 'build_package',
          action: 'sign_package',
          dependsOn: ['step-build-android'],
          riskLevel: 'high',
          timeoutMs: 25000,
        },
      ],
    },
  },
  {
    id: 'tmpl-system-diagnostic-health-audit',
    name: 'System Health Diagnostic & Safe Rollback',
    category: 'recovery',
    description: 'Runs target health check probes, tests system invariants, and automatically coordinates compensating rollback if anomalies exist.',
    definition: {
      id: 'wf-system-diagnostic',
      name: 'System Diagnostic & Health Audit',
      description: 'Verify device health and integrity, triggering automated rollback if runtime health fails.',
      version: '1.0.0',
      schemaVersion: '2.0',
      trigger: 'cron',
      tags: ['health', 'diagnostic', 'rollback'],
      rollbackStrategy: 'atomic',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      steps: [
        {
          id: 'step-device-health-probe',
          name: 'Probe Target Device Health',
          engineTarget: 'deployment_engine',
          action: 'verify_health',
          riskLevel: 'low',
          timeoutMs: 20000,
          verificationProbe: {
            probeName: 'healthy_probe',
            expectedOutputKeys: ['healthy', 'verdict'],
          },
        },
        {
          id: 'step-log-memory-diagnostic',
          name: 'Record Health Verdict to Memory',
          engineTarget: 'memory_engine',
          action: 'record_diagnostic',
          dependsOn: ['step-device-health-probe'],
          riskLevel: 'low',
          timeoutMs: 15000,
        },
      ],
    },
  },
];
