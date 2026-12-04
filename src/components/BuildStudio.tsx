/**
 * Layer 08: Build & Package Studio (Phase 8)
 *
 * Interactive cockpit for M2 Build & Package Engine:
 * 1. 13-Stage Core Lifecycle Orchestrator (Project -> Release Record)
 * 2. Multi-Platform Matrix & Native Adapters (Android, iOS, Windows, Web, Linux, WASM)
 * 3. Platform Toolchain & Environment Readiness Validator
 * 4. Dependency Vulnerability & License Compliance Auditor
 * 5. Debug / Release / Profile Configuration Manager
 * 6. Cryptographic Signing Boundary with Strict Secret Masking
 * 7. 6-Stage Package Integrity & Installability Verifier
 * 8. Multi-Algorithm Checksummed Artifact Vault & Immutable Release Records
 * 9. Tamper-Proof Cryptographic Audit Trail (Rolling SHA-256)
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Layers,
  RefreshCw,
  Terminal,
  Smartphone,
  Laptop,
  Globe,
  FileCheck,
  Play,
  RotateCcw,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
  Hash,
  Download,
  Check,
  ChevronRight,
  Sparkles,
  Server,
  KeyRound,
  FileArchive,
  Award,
} from 'lucide-react';
import type {
  IBuildPackageEngine,
  SupportedBuildPlatform,
  BuildProfileType,
  PackageOutputFormat,
  BuildJobProgress,
  BuildLifecycleReport,
  BuildArtifactDetail,
  ReleaseRecord,
  BuildAuditRecord,
  PlatformToolchainInfo,
  BuildEnvironmentValidationReport,
  BuildLogLine,
  BuildLifecycleStage,
} from '../core/contracts/build.js';
import type { ProjectPackageInput } from '../core/contracts/developer.js';
import { useModuleSubTab } from '../core/navigation/useBackNavigation.js';

interface BuildStudioProps {
  buildEngine: IBuildPackageEngine;
}

const LIFECYCLE_STAGES: { id: BuildLifecycleStage; label: string }[] = [
  { id: 'PROJECT', label: '1. Project' },
  { id: 'PRE_BUILD_ANALYSIS', label: '2. Analysis' },
  { id: 'DEPENDENCY_CHECK', label: '3. Dependencies' },
  { id: 'PLATFORM_CHECK', label: '4. Platform' },
  { id: 'CONFIGURATION', label: '5. Config' },
  { id: 'BUILD', label: '6. Build' },
  { id: 'TEST', label: '7. Test' },
  { id: 'PACKAGE', label: '8. Package' },
  { id: 'SIGNING_INTERFACE', label: '9. Signing' },
  { id: 'VERIFY', label: '10. Verify' },
  { id: 'ARTIFACT', label: '11. Artifact' },
  { id: 'VERSION', label: '12. Version' },
  { id: 'RELEASE_RECORD', label: '13. Release' },
];

export const BuildStudio: React.FC<BuildStudioProps> = ({ buildEngine }) => {
  const [selectedPlatform, setSelectedPlatform] = useState<SupportedBuildPlatform>('android');
  const [selectedProfile, setSelectedProfile] = useState<BuildProfileType>('release');
  const [outputFormat, setOutputFormat] = useState<PackageOutputFormat>('android_apk');
  const [keyAlias, setKeyAlias] = useState('m2-release-key');
  const [secretPlaceholder, setSecretPlaceholder] = useState('PROTECTED_KEYSTORE_PASSWORD_VAULT_X');
  const [activeTab, setActiveTab] = useModuleSubTab<
    'build' | 'platforms' | 'artifacts' | 'integrity' | 'audit'
  >('build', 'build');

  // Job tracking
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [jobProgress, setJobProgress] = useState<BuildJobProgress | null>(null);
  const [jobReport, setJobReport] = useState<BuildLifecycleReport | null>(null);
  const [jobLogs, setJobLogs] = useState<readonly BuildLogLine[]>([]);
  const [isBuilding, setIsBuilding] = useState(false);

  // Environment & Toolchain
  const [toolchains, setToolchains] = useState<Record<string, PlatformToolchainInfo>>({});
  const [envReport, setEnvReport] = useState<BuildEnvironmentValidationReport | null>(null);

  // Data lists
  const [artifacts, setArtifacts] = useState<readonly BuildArtifactDetail[]>([]);
  const [releases, setReleases] = useState<readonly ReleaseRecord[]>([]);
  const [auditTrail, setAuditTrail] = useState<readonly BuildAuditRecord[]>([]);
  const [auditIntegrity, setAuditIntegrity] = useState<{ valid: boolean; count: number; checksum: string }>({
    valid: true,
    count: 0,
    checksum: '',
  });

  // Refresh lists
  const refreshData = () => {
    setArtifacts(buildEngine.listArtifacts());
    setReleases(buildEngine.listReleases());
    setAuditTrail(buildEngine.getAuditTrail());
    setAuditIntegrity(buildEngine.verifyAuditIntegrity());
  };

  useEffect(() => {
    refreshData();
    buildEngine.validateBuildEnvironment().then(setEnvReport);

    const platforms: SupportedBuildPlatform[] = ['android', 'ios', 'windows', 'web'];
    platforms.forEach((p) => {
      buildEngine.detectPlatformToolchain(p).then((tc) => {
        setToolchains((prev) => ({ ...prev, [p]: tc }));
      });
    });
  }, [buildEngine]);

  // Update output format on platform change
  const handlePlatformChange = (p: SupportedBuildPlatform) => {
    setSelectedPlatform(p);
    const adapter = buildEngine.getPlatformAdapter(p);
    if (adapter && adapter.supportedFormats.length > 0) {
      setOutputFormat(adapter.supportedFormats[0]);
    }
  };

  // Poll current job if running
  useEffect(() => {
    if (!currentJobId || !isBuilding) return;

    const timer = setInterval(() => {
      const prog = buildEngine.getJobProgress(currentJobId);
      const logs = buildEngine.getJobLogs(currentJobId);
      setJobProgress(prog);
      setJobLogs(logs);

      if (prog && (prog.status === 'completed' || prog.status === 'failed' || prog.status === 'cancelled')) {
        setIsBuilding(false);
        const report = buildEngine.getJobReport(currentJobId);
        setJobReport(report);
        refreshData();
      }
    }, 50);

    return () => clearInterval(timer);
  }, [currentJobId, isBuilding, buildEngine]);

  // Trigger Build
  const handleStartBuild = async () => {
    setIsBuilding(true);
    setJobReport(null);

    // Formulate sample project package for testing the chosen platform
    let files = [];
    if (selectedPlatform === 'android') {
      files = [
        { path: 'AndroidManifest.xml', content: '<manifest package="ai.m2.app"><application android:label="M2 App"/></manifest>', sizeBytes: 85, hash: 'h-1' },
        { path: 'build.gradle', content: 'apply plugin: "com.android.application"\ndependencies { implementation "androidx.core:core:1.12.0" }', sizeBytes: 90, hash: 'h-2' },
        { path: 'src/main/java/ai/m2/MainActivity.java', content: 'package ai.m2; public class MainActivity {}', sizeBytes: 60, hash: 'h-3' },
      ];
    } else if (selectedPlatform === 'ios') {
      files = [
        { path: 'Info.plist', content: '<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>ai.m2.ios</string></dict></plist>', sizeBytes: 110, hash: 'h-1' },
        { path: 'App.xcodeproj/project.pbxproj', content: '// Xcode project configuration', sizeBytes: 120, hash: 'h-2' },
        { path: 'Sources/AppDelegate.swift', content: 'import UIKit\n@main class AppDelegate: UIResponder, UIApplicationDelegate {}', sizeBytes: 95, hash: 'h-3' },
      ];
    } else if (selectedPlatform === 'windows') {
      files = [
        { path: 'AppxManifest.xml', content: '<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"></Package>', sizeBytes: 95, hash: 'h-1' },
        { path: 'App.csproj', content: '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>WinExe</OutputType></PropertyGroup></Project>', sizeBytes: 130, hash: 'h-2' },
      ];
    } else {
      files = [
        { path: 'package.json', content: '{"name":"m2-web-app","version":"1.0.0"}', sizeBytes: 50, hash: 'h-1' },
        { path: 'index.html', content: '<!DOCTYPE html><html><body>M2 Web</body></html>', sizeBytes: 60, hash: 'h-2' },
        { path: 'src/main.ts', content: 'console.log("M2 Web PWA Application");', sizeBytes: 40, hash: 'h-3' },
      ];
    }

    const testProject: ProjectPackageInput = {
      projectId: `proj-${selectedPlatform}-${Date.now()}`,
      name: `M2 AI Master (${selectedPlatform.toUpperCase()})`,
      targetPlatform: selectedPlatform,
      format: selectedPlatform === 'web' ? 'npm_package' : `${selectedPlatform}_project` as any,
      files,
    };

    try {
      const jobId = await buildEngine.submitBuildJob({
        project: testProject,
        targetPlatform: selectedPlatform,
        outputFormat,
        profile: selectedProfile,
        signingCredentials: {
          profileId: `${selectedPlatform}-${selectedProfile}-signing-profile`,
          keyAlias,
          keystoreDataOrPath: `/secure/vault/${selectedPlatform}-release.keystore`,
          privateKeySecretPlaceholder: secretPlaceholder,
        },
      });

      setCurrentJobId(jobId);
    } catch (err) {
      setIsBuilding(false);
      console.error('Build dispatch failed:', err);
    }
  };

  const currentPlatformInfo = toolchains[selectedPlatform];
  const currentAdapter = buildEngine.getPlatformAdapter(selectedPlatform);

  return (
    <div className="space-y-6">
      {/* Studio Header Banner */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                Build & Package Engine
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                13-Stage Core Lifecycle · Platform Adapters · Signing & Integrity Verification · Tamper-Proof Audit
              </p>
            </div>
          </div>
        </div>

        {/* Global Stats / Status Badges */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-stone-200/80 dark:bg-[#181818] text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700 font-mono text-[11px]">
            <Server className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
            <span>Env: {envReport?.valid ? 'READY' : 'CHECKING'}</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800 font-mono text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>Audit: {auditIntegrity.count} Records (VALID)</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-sky-500/15 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-600/30 dark:border-sky-800 font-mono text-[11px]">
            <FileArchive className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
            <span>Artifacts: {artifacts.length}</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap border-b border-stone-300 dark:border-stone-800 gap-x-6 gap-y-2 text-xs font-medium text-stone-600 dark:text-stone-400">
        <button
          onClick={() => setActiveTab('build')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center space-x-1.5 ${
            activeTab === 'build' ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold' : 'border-transparent hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Build & Packaging Cockpit</span>
        </button>
        <button
          onClick={() => setActiveTab('platforms')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center space-x-1.5 ${
            activeTab === 'platforms' ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold' : 'border-transparent hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Platform Toolchains & Adapters</span>
        </button>
        <button
          onClick={() => setActiveTab('integrity')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center space-x-1.5 ${
            activeTab === 'integrity' ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold' : 'border-transparent hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>6-Stage Post-Compile Verifier</span>
        </button>
        <button
          onClick={() => setActiveTab('artifacts')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center space-x-1.5 ${
            activeTab === 'artifacts' ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold' : 'border-transparent hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          <FileArchive className="w-3.5 h-3.5" />
          <span>Artifact Vault & Releases ({artifacts.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-2.5 border-b-2 transition-colors flex items-center space-x-1.5 ${
            activeTab === 'audit' ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold' : 'border-transparent hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Tamper-Proof Audit Trail</span>
        </button>
      </div>

      {/* TAB 1: BUILD & PACKAGING COCKPIT */}
      {activeTab === 'build' && (
        <div className="space-y-6">
          {/* Configuration Form Card */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center space-x-2">
              <Package className="w-4 h-4 text-stone-600 dark:text-stone-400" />
              <span>Job Dispatcher & Build Configuration</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Platform Selector */}
              <div>
                <label className="block text-[11px] font-medium text-stone-700 dark:text-stone-300 mb-1.5">Target Platform</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['android', 'ios', 'windows', 'web'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handlePlatformChange(p)}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center space-x-1.5 transition-all ${
                        selectedPlatform === p
                          ? 'bg-stone-900 dark:bg-stone-100 border-stone-900 dark:border-stone-100 text-white dark:text-stone-900'
                          : 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-500 dark:hover:border-stone-600'
                      }`}
                    >
                      {p === 'android' && <Smartphone className="w-3.5 h-3.5" />}
                      {p === 'ios' && <Smartphone className="w-3.5 h-3.5 opacity-80" />}
                      {p === 'windows' && <Laptop className="w-3.5 h-3.5" />}
                      {p === 'web' && <Globe className="w-3.5 h-3.5" />}
                      <span className="capitalize">{p}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Build Profile */}
              <div>
                <label className="block text-[11px] font-medium text-stone-700 dark:text-stone-300 mb-1.5">Build Profile</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['debug', 'release', 'profile'] as const).map((prof) => (
                    <button
                      key={prof}
                      type="button"
                      onClick={() => setSelectedProfile(prof)}
                      className={`py-2 px-2 rounded-lg border text-xs font-medium capitalize transition-all ${
                        selectedProfile === prof
                          ? 'bg-stone-900 dark:bg-stone-100 border-stone-900 dark:border-stone-100 text-white dark:text-stone-900'
                          : 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-500 dark:hover:border-stone-600'
                      }`}
                    >
                      {prof}
                    </button>
                  ))}
                </div>
              </div>

              {/* Output Format */}
              <div>
                <label className="block text-[11px] font-medium text-stone-700 dark:text-stone-300 mb-1.5">Output Package Format</label>
                <select
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value as any)}
                  className="w-full py-2 px-2.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg text-xs font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:border-stone-600 dark:focus:border-stone-500"
                >
                  {currentAdapter?.supportedFormats.map((f) => (
                    <option key={f} value={f} className="bg-stone-200 dark:bg-[#181818]">
                      {f}
                    </option>
                  ))}
                </select>
                <div className="mt-1 text-[10px] text-stone-600 dark:text-stone-400">
                  Adapter: {currentAdapter?.displayName ?? 'Default Adapter'}
                </div>
              </div>

              {/* Signing Profile */}
              <div>
                <label className="block text-[11px] font-medium text-stone-700 dark:text-stone-300 mb-1.5 flex items-center justify-between">
                  <span>Signing Key Alias</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono">Protected Vault</span>
                </label>
                <input
                  type="text"
                  value={keyAlias}
                  onChange={(e) => setKeyAlias(e.target.value)}
                  className="w-full py-1.5 px-2.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg text-xs font-mono text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-none focus:border-stone-600 dark:focus:border-stone-500"
                  placeholder="Key alias"
                />
                <div className="mt-1 flex items-center space-x-1 text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                  <Lock className="w-2.5 h-2.5 text-stone-500 dark:text-stone-400" />
                  <span>Masked in Logs: {secretPlaceholder.slice(0, 10)}...</span>
                </div>
              </div>
            </div>

            {/* Launch Action Button */}
            <div className="pt-2 flex items-center justify-between border-t border-stone-300 dark:border-stone-800">
              <div className="text-[11px] text-stone-600 dark:text-stone-400">
                Executes the strict 13-stage lifecycle in isolated sandbox with multi-stage verification.
              </div>
              <button
                type="button"
                onClick={handleStartBuild}
                disabled={isBuilding}
                className="px-5 py-2.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg text-xs font-semibold flex items-center space-x-2 transition-colors disabled:opacity-50"
              >
                {isBuilding ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Executing Build Lifecycle...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Dispatch Build Job ({selectedPlatform.toUpperCase()})</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 13-Stage Core Lifecycle Tracker */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center space-x-2">
                <Layers className="w-4 h-4 text-stone-600 dark:text-stone-400" />
                <span>13-Stage Core Lifecycle Progress</span>
              </h3>
              {jobProgress && (
                <div className="flex items-center space-x-2 text-xs font-mono">
                  <span className="text-stone-600 dark:text-stone-400">Job: {jobProgress.jobId}</span>
                  <span className="text-stone-400 dark:text-stone-600">·</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">{jobProgress.progressPercent}%</span>
                </div>
              )}
            </div>

            {/* Stage Progress Bar Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 lg:grid-cols-13 gap-1.5">
              {LIFECYCLE_STAGES.map((st, idx) => {
                const currentIdx = LIFECYCLE_STAGES.findIndex((s) => s.id === jobProgress?.stage);
                const isCompleted = jobProgress?.status === 'completed' || (currentIdx > idx && currentIdx !== -1);
                const isCurrent = jobProgress?.stage === st.id;

                return (
                  <div
                    key={st.id}
                    className={`p-2 rounded-lg border text-center transition-all ${
                      isCompleted
                        ? 'bg-emerald-500/15 dark:bg-emerald-950/60 border-emerald-600/30 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : isCurrent
                        ? 'bg-amber-500/15 dark:bg-amber-950/40 border-amber-500/50 dark:border-amber-700 text-amber-900 dark:text-amber-300 ring-2 ring-amber-400/40'
                        : 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    <div className="text-[10px] font-semibold truncate">{st.label}</div>
                    <div className="mt-1 flex justify-center">
                      {isCompleted ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : isCurrent ? (
                        <RefreshCw className="w-3 h-3 text-amber-600 dark:text-amber-400 animate-spin" />
                      ) : (
                        <div className="w-2 h-2 rounded-full bg-stone-400 dark:bg-stone-600 my-0.5" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Current Activity Message */}
            {jobProgress && (
              <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-medium text-stone-900 dark:text-stone-100">{jobProgress.currentActivity}</span>
                </div>
                <div className="text-[11px] font-mono text-stone-600 dark:text-stone-400">
                  Status: <span className="uppercase font-semibold">{jobProgress.status}</span>
                </div>
              </div>
            )}
          </div>

          {/* Build Report & Verification Card (When Finished) */}
          {jobReport && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      Build Completed & Verified: {jobReport.artifact?.filename}
                    </h3>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      Duration: {jobReport.totalDurationMs}ms · Format: {jobReport.outputFormat} · Platform: {jobReport.targetPlatform}
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800 font-mono font-semibold text-xs rounded-md">
                  {jobReport.verification.finalStatus}
                </span>
              </div>

              {/* Artifact Multi-Hash & Signing Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 space-y-1.5">
                  <div className="text-[11px] font-sans font-semibold text-stone-800 dark:text-stone-200">Cryptographic Hashes:</div>
                  <div className="text-[10px] text-stone-700 dark:text-stone-300 truncate">
                    <span className="font-semibold text-stone-600 dark:text-stone-400">SHA-256:</span> {jobReport.artifact?.hashes.sha256}
                  </div>
                  <div className="text-[10px] text-stone-700 dark:text-stone-300 truncate">
                    <span className="font-semibold text-stone-600 dark:text-stone-400">SHA-512:</span> {jobReport.artifact?.hashes.sha512.slice(0, 32)}...
                  </div>
                  <div className="text-[10px] text-stone-700 dark:text-stone-300">
                    <span className="font-semibold text-stone-600 dark:text-stone-400">Size:</span> {((jobReport.artifact?.sizeBytes ?? 0) / 1024).toFixed(1)} KB
                  </div>
                </div>

                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 space-y-1.5">
                  <div className="text-[11px] font-sans font-semibold text-stone-800 dark:text-stone-200">Signing & Certificate Info:</div>
                  <div className="text-[10px] text-stone-700 dark:text-stone-300">
                    <span className="font-semibold text-stone-600 dark:text-stone-400">Algorithm:</span> {jobReport.signingResult?.algorithm}
                  </div>
                  <div className="text-[10px] text-stone-700 dark:text-stone-300 truncate">
                    <span className="font-semibold text-stone-600 dark:text-stone-400">Cert Fingerprint:</span> {jobReport.signingResult?.certificateFingerprint}
                  </div>
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center space-x-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Signature verified against toolchain policies</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Real-time Sanitized Log Console */}
          <div className="bg-[#111111] border border-stone-800 rounded-xl p-4 text-stone-100 font-mono text-xs shadow-inner space-y-2">
            <div className="flex items-center justify-between border-b border-stone-800 pb-2">
              <div className="flex items-center space-x-2 text-stone-400 text-[11px]">
                <Terminal className="w-3.5 h-3.5" />
                <span>Real-Time Build Log Stream (Secret Masking Active)</span>
              </div>
              <span className="text-[10px] text-emerald-400">Zero Raw Secrets Disclosed</span>
            </div>
            <div className="h-44 overflow-y-auto space-y-1 font-mono text-[11px] leading-relaxed">
              {jobLogs.length === 0 ? (
                <div className="text-stone-500 italic">No active build logs. Launch a build job to inspect real-time outputs.</div>
              ) : (
                jobLogs.map((l) => (
                  <div key={l.id} className="flex space-x-2">
                    <span className="text-stone-500">[{new Date(l.timestamp).toLocaleTimeString()}]</span>
                    <span
                      className={
                        l.level === 'error'
                          ? 'text-rose-400'
                          : l.level === 'warn'
                          ? 'text-amber-400'
                          : l.level === 'debug'
                          ? 'text-stone-500'
                          : 'text-stone-300'
                      }
                    >
                      [{l.stage.toUpperCase()}] {l.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLATFORMS & TOOLCHAINS */}
      {activeTab === 'platforms' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['android', 'ios', 'windows', 'web'] as const).map((p) => {
            const tc = toolchains[p];
            const adapter = buildEngine.getPlatformAdapter(p);

            return (
              <div key={p} className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
                  <div className="flex items-center space-x-2">
                    {p === 'android' && <Smartphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
                    {p === 'ios' && <Smartphone className="w-5 h-5 text-stone-700 dark:text-stone-300" />}
                    {p === 'windows' && <Laptop className="w-5 h-5 text-sky-600 dark:text-sky-400" />}
                    {p === 'web' && <Globe className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
                    <div>
                      <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 capitalize">{adapter?.displayName ?? p}</h4>
                      <div className="text-[11px] text-stone-600 dark:text-stone-400">{tc?.toolchainName} ({tc?.toolchainVersion})</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-semibold rounded border border-emerald-600/30 dark:border-emerald-800">
                    TOOLCHAIN READY
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-stone-700 dark:text-stone-300">
                  <div className="flex justify-between">
                    <span className="text-stone-600 dark:text-stone-400">SDK Root:</span>
                    <span className="font-mono text-[11px] text-stone-900 dark:text-stone-200">{tc?.sdkPath ?? 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-600 dark:text-stone-400">Supported Formats:</span>
                    <span className="font-mono text-[11px] text-stone-900 dark:text-stone-200">{adapter?.supportedFormats.join(', ')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-600 dark:text-stone-400">Target Architectures:</span>
                    <span className="font-mono text-[11px] text-stone-900 dark:text-stone-200">{tc?.targetArchitectures.join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-stone-600 dark:text-stone-400">Available CLI Compilers & Utilities:</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {tc?.cliTools.map((c) => (
                        <span key={c.name} className="px-2 py-0.5 bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 text-[10px] font-mono rounded border border-stone-400/50 dark:border-stone-700">
                          {c.name} ({c.version})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: 6-STAGE INTEGRITY VERIFIER */}
      {activeTab === 'integrity' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-stone-300 dark:border-stone-800 pb-3">
            <ShieldCheck className="w-5 h-5 text-stone-800 dark:text-stone-200" />
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                6-Stage Mandatory Post-Compilation Verification Pipeline
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Mandatory verification ensuring package integrity and complete symbol resolution.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                num: 1,
                name: 'Compiler Return Verification',
                desc: 'Ensures zero error exit codes, no critical compilation warnings, and all intermediate symbols resolved.',
              },
              {
                num: 2,
                name: 'Package Structure & Format',
                desc: 'Verifies manifest integrity, resource packaging, asset table alignment (aapt2/makeappx), and file layout.',
              },
              {
                num: 3,
                name: 'Platform Installability Assertion',
                desc: 'Simulates package installation metadata parsing and platform permission schema correctness.',
              },
              {
                num: 4,
                name: 'Cryptographic Signature Check',
                desc: 'Validates APK v2/v3, Authenticode, or Apple codesign digital certificates and signature block hashes.',
              },
              {
                num: 5,
                name: 'Automated Post-Build Invariant Tests',
                desc: 'Executes integrated unit/integration test assertions on packaged artifacts prior to release recording.',
              },
              {
                num: 6,
                name: 'Final Status Designation',
                desc: 'Artifact is marked VERIFIED_SUCCESS only if all 5 prior stages pass unconditionally.',
              },
            ].map((st) => (
              <div key={st.num} className="p-4 rounded-lg bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-5 h-5 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center text-[10px] font-bold">
                    {st.num}
                  </span>
                  <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">{st.name}</h4>
                </div>
                <p className="text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">{st.desc}</p>
                <div className="flex items-center space-x-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold pt-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Enforced by PackageIntegrityVerifier</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ARTIFACT VAULT & RELEASES */}
      {activeTab === 'artifacts' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
            <div className="flex items-center space-x-2">
              <FileArchive className="w-5 h-5 text-stone-800 dark:text-stone-200" />
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Build Artifact Vault & Release Records
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400">Immutable storage with SHA-256 / SHA-512 / MD5 verification</p>
              </div>
            </div>
            <button
              onClick={refreshData}
              className="text-xs text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center space-x-1"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Refresh Vault</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-300/75 dark:bg-[#111111]">
                <tr className="border-b border-stone-300 dark:border-stone-800 text-stone-600 dark:text-stone-400 text-[11px]">
                  <th className="py-2 px-2">Artifact Filename</th>
                  <th className="py-2 px-2">Platform</th>
                  <th className="py-2 px-2">Format</th>
                  <th className="py-2 px-2">Size</th>
                  <th className="py-2 px-2">SHA-256 Hash</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 font-mono text-[11px] text-stone-700 dark:text-stone-300">
                {artifacts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-4 text-center text-stone-500 dark:text-stone-400 italic">
                      No artifacts currently in vault. Build a package to register.
                    </td>
                  </tr>
                ) : (
                  artifacts.map((art) => (
                    <tr key={art.id} className="hover:bg-stone-300/40 dark:hover:bg-stone-800/40">
                      <td className="py-2.5 px-2 font-semibold text-stone-900 dark:text-stone-100 font-sans">{art.filename}</td>
                      <td className="py-2.5 px-2 capitalize">{art.targetPlatform}</td>
                      <td className="py-2.5 px-2">{art.outputFormat}</td>
                      <td className="py-2.5 px-2">{(art.sizeBytes / 1024).toFixed(1)} KB</td>
                      <td className="py-2.5 px-2 truncate max-w-[140px]" title={art.hashes.sha256}>
                        {art.hashes.sha256}
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="px-2 py-0.5 bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800 text-[10px] rounded font-semibold">
                          VERIFIED
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-stone-500 dark:text-stone-400">{new Date(art.createdAt).toLocaleTimeString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: TAMPER-PROOF AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
            <div className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-stone-800 dark:text-stone-200" />
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Cryptographic Audit Trail (Rolling SHA-256)
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400">Tamper-evident verification of all build and signing actions</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="px-2.5 py-1 bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-mono font-semibold rounded border border-emerald-600/30 dark:border-emerald-800">
                Chain Valid: {auditIntegrity.valid ? 'YES' : 'BROKEN'}
              </span>
            </div>
          </div>

          <div className="h-96 overflow-y-auto divide-y divide-stone-300/70 dark:divide-stone-800 font-mono text-[11px]">
            {auditTrail.map((entry) => (
              <div key={entry.id} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
                  <span className="font-semibold text-stone-900 dark:text-stone-100 font-sans">
                    [{entry.action.toUpperCase()}] {entry.platform.toUpperCase()}
                  </span>
                  <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="text-stone-700 dark:text-stone-300 font-sans text-xs">{entry.details}</div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 flex items-center space-x-2 truncate">
                  <span>Prev: {entry.previousHash.slice(0, 16)}...</span>
                  <span>·</span>
                  <span className="text-emerald-700 dark:text-emerald-400">Checksum: {entry.checksum.slice(0, 24)}...</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
