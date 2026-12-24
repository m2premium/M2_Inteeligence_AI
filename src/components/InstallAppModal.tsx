/**
 * M2 Universal Install App & Update Center Modal (M2-UNIVERSAL-INSTALL-023)
 * - Detects and highlights current device platform (Android, iPhone/iPad, Windows/macOS/Linux)
 * - Displays authoritative install state, current/latest version, SHA-256 manifest verification, & release notes
 * - Honest native build readiness: marks APK/IPA/Desktop native installers NOT CONFIGURED when toolchains/signing are absent
 * - Never generates fake native download links; offers genuine PWA install + downloadable Web App/Launcher/TWA kits
 * - Safe updates: warns if active unsaved input is detected and supports acknowledging a version so users are not nagged
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Download,
  Loader2,
  Monitor,
  Package,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildAppPackage,
  formatBytes,
  triggerPackageDownload,
  type BuiltAppPackage,
  type InstallPlatform,
} from '../lib/appPackageBuilder.js';
import type {
  DesktopOS,
  InstallState,
  SignedUpdateManifest,
} from '../lib/installUpdateCore.js';
import type { PlatformBuildStatusMap } from '../hooks/usePWAInstall.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

export interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  installState: InstallState;
  isInstallable: boolean;
  isInstalled: boolean;
  isInstalling: boolean;
  installFailed: boolean;
  installError: string | null;
  isUpdating: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  desktopOS: DesktopOS;
  deviceLabel: string;
  pwaSupported: boolean;
  hasUpdate: boolean;
  visibleUpdate: boolean;
  currentVersion: string;
  savedVersion: string;
  latestVersion: string;
  manifest: SignedUpdateManifest | null;
  manifestVerified: boolean | null;
  platformStatus: PlatformBuildStatusMap | null;
  checkingUpdate: boolean;
  lastCheckStatus: 'idle' | 'up_to_date' | 'update_found' | 'offline' | 'integrity_error';
  unsavedWorkDetected: boolean;
  onInstallDirect: () => Promise<boolean>;
  onCheckForUpdates: () => Promise<boolean>;
  onApplyUpdate: (force?: boolean) => boolean;
  onAcknowledgeUpdate: () => void;
  onDismissUnsavedWarning: () => void;
}

const STATE_BADGE_MAP: Record<InstallState, { label: string; className: string }> = {
  NOT_INSTALLED: {
    label: 'Not Installed',
    className: 'bg-stone-200 dark:bg-[#243044] text-stone-700 dark:text-stone-300',
  },
  INSTALL_AVAILABLE: {
    label: 'Install Available',
    className: 'bg-sky-500/15 text-sky-800 dark:text-sky-300',
  },
  INSTALLING: {
    label: 'Installing…',
    className: 'bg-sky-500/20 text-sky-800 dark:text-sky-200',
  },
  INSTALLED: {
    label: 'Installed',
    className: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
  },
  UPDATE_AVAILABLE: {
    label: 'Update Available',
    className: 'bg-amber-500/20 text-amber-800 dark:text-amber-300',
  },
  UP_TO_DATE: {
    label: 'Up to Date',
    className: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
  },
  INSTALLATION_FAILED: {
    label: 'Installation Failed',
    className: 'bg-rose-500/15 text-rose-800 dark:text-rose-300',
  },
  PLATFORM_NOT_SUPPORTED: {
    label: 'Not Supported',
    className: 'bg-stone-300/60 dark:bg-stone-800 text-stone-700 dark:text-stone-300',
  },
};

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  isOpen,
  onClose,
  installState,
  isInstallable,
  isInstalled,
  isInstalling,
  installFailed,
  installError,
  isUpdating,
  isIOS,
  isAndroid,
  desktopOS,
  deviceLabel,
  pwaSupported,
  hasUpdate,
  visibleUpdate,
  currentVersion,
  savedVersion,
  latestVersion,
  manifest,
  manifestVerified,
  platformStatus,
  checkingUpdate,
  lastCheckStatus,
  unsavedWorkDetected,
  onInstallDirect,
  onCheckForUpdates,
  onApplyUpdate,
  onAcknowledgeUpdate,
  onDismissUnsavedWarning,
}) => {
  const defaultPlatform: InstallPlatform = isIOS ? 'iphone' : isAndroid ? 'android' : 'system';
  const [selectedPlatform, setSelectedPlatform] = useState<InstallPlatform>(defaultPlatform);
  const [isCompiling, setIsCompiling] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [builtPackages, setBuiltPackages] = useState<Partial<Record<InstallPlatform, BuiltAppPackage>>>({});
  const [buildError, setBuildError] = useState<string | null>(null);
  const [directInstallMsg, setDirectInstallMsg] = useState<string | null>(null);
  const urlsRef = useRef<string[]>([]);

  useHistoryOverlay({
    id: 'modal:install_app',
    isOpen,
    tier: 'modal',
    label: 'Install Your App',
    onClose,
  });

  useEffect(() => {
    if (isOpen) {
      setSelectedPlatform(isIOS ? 'iphone' : isAndroid ? 'android' : 'system');
      setBuildError(null);
      setDirectInstallMsg(null);
      void onCheckForUpdates();
    }
  }, [isOpen, isIOS, isAndroid, onCheckForUpdates]);

  useEffect(() => {
    return () => {
      for (const url of urlsRef.current) {
        URL.revokeObjectURL(url);
      }
      urlsRef.current = [];
    };
  }, []);

  if (!isOpen) return null;

  const appDisplayName = manifest?.appName || 'M2 Intelligence AI';
  const stateBadge = STATE_BADGE_MAP[installState];

  const computerOsLabel =
    desktopOS === 'windows'
      ? 'Windows'
      : desktopOS === 'macos'
        ? 'macOS'
        : desktopOS === 'linux'
          ? 'Linux'
          : 'Windows / macOS / Linux';

  const platformMeta: Record<
    InstallPlatform,
    {
      title: string;
      subtitle: string;
      badge: string;
      nativeEntry: PlatformBuildStatusMap[keyof PlatformBuildStatusMap] | null;
      description: string;
      kitLabel: string;
      steps: string[];
      accentClass: string;
      iconBgClass: string;
      buttonClass: string;
    }
  > = {
    android: {
      title: 'Android',
      subtitle: 'Android App & PWA',
      badge: 'Phone / Tablet',
      nativeEntry: platformStatus?.android ?? null,
      description:
        'Install directly as a standalone Android Web App (PWA) where supported, or download the verified Android PWA & TWA developer kit (.zip).',
      kitLabel: 'Download Android Kit (.zip)',
      steps: [
        'Recommended: Tap "Install Directly" below (or Chrome menu → Add to Home screen).',
        'For developer APK/AAB builds: Download the Android Kit (.zip) and follow README-ANDROID.txt with Bubblewrap CLI.',
      ],
      accentClass: 'border-emerald-500/60 bg-emerald-500/10 ring-1 ring-emerald-500/30',
      iconBgClass: 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300',
      buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
    iphone: {
      title: 'iPhone / iPad',
      subtitle: 'iOS Home Screen & WebClip',
      badge: 'iOS / iPadOS',
      nativeEntry: platformStatus?.ios ?? null,
      description:
        'Add directly to your Home Screen via Safari, or download a real Apple WebClip profile (.mobileconfig) with embedded icon and full-screen launch mode.',
      kitLabel: 'Download WebClip (.mobileconfig)',
      steps: [
        'In Safari: Tap Share → scroll down → Add to Home Screen → Add.',
        'Alternative profile: Download the .mobileconfig file, then open Settings → Profile Downloaded → Install.',
      ],
      accentClass: 'border-sky-500/60 bg-sky-500/10 ring-1 ring-sky-500/30',
      iconBgClass: 'bg-sky-600/15 text-sky-700 dark:text-sky-300',
      buttonClass: 'bg-sky-600 hover:bg-sky-700 text-white',
    },
    system: {
      title: 'Computer',
      subtitle: `Desktop (${computerOsLabel})`,
      badge: 'Windows / macOS / Linux',
      nativeEntry: platformStatus?.desktop ?? null,
      description:
        'Install directly in Chrome or Edge as a standalone desktop window, or download the multi-OS launcher kit (.zip) for Windows, macOS, and Linux.',
      kitLabel: 'Download Launcher Kit (.zip)',
      steps: [
        'Recommended: Tap "Install Directly" in Chrome or Edge for a standalone app window.',
        'Or unzip the Launcher Kit: Windows (.bat/.url), macOS (.command), or Linux (.desktop).',
      ],
      accentClass: 'border-indigo-500/60 bg-indigo-500/10 ring-1 ring-indigo-500/30',
      iconBgClass: 'bg-indigo-600/15 text-indigo-700 dark:text-indigo-300',
      buttonClass: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    },
  };

  const activeMeta = platformMeta[selectedPlatform];
  const activeBuilt = builtPackages[selectedPlatform];
  const nativeConfigured = Boolean(activeMeta.nativeEntry?.available && activeMeta.nativeEntry.downloadUrl);

  const handleCompileAndDownload = async () => {
    setBuildError(null);
    setDirectInstallMsg(null);
    setIsCompiling(true);
    setProgressPercent(5);
    setProgressLabel('Preparing verified package…');

    try {
      const pkg = await buildAppPackage(selectedPlatform, ({ percent, label }) => {
        setProgressPercent(percent);
        setProgressLabel(label);
      });
      urlsRef.current.push(pkg.downloadUrl);
      setBuiltPackages((prev) => ({ ...prev, [selectedPlatform]: pkg }));
      triggerPackageDownload(pkg);
    } catch (err) {
      setBuildError(
        err instanceof Error ? err.message : 'Unable to prepare package. Please try again.'
      );
    } finally {
      setIsCompiling(false);
    }
  };

  const handleDirectInstall = async () => {
    setDirectInstallMsg(null);
    setBuildError(null);
    const ok = await onInstallDirect();
    if (ok) {
      setDirectInstallMsg(`${appDisplayName} installed on this device!`);
    }
  };

  return (
    <div
      id="install-app-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Install Your App"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        id="install-app-modal"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f4f7fb] dark:bg-[#121822] text-stone-950 dark:text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-white/85 dark:bg-[#18202e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-600/15 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-extrabold tracking-tight">
                  {visibleUpdate ? 'UPDATE & INSTALL APP' : 'INSTALL YOUR APP'}
                </h3>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${stateBadge.className}`}>
                  {stateBadge.label}
                </span>
              </div>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 truncate">
                {visibleUpdate
                  ? 'Apply the latest update above first, or choose a platform below to install.'
                  : 'Choose your device platform to install or download this application.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              id="install-modal-check-update-btn"
              onClick={() => void onCheckForUpdates()}
              disabled={checkingUpdate}
              title="Check for app updates"
              className="px-2.5 py-1.5 rounded-lg border border-[#b8cae2] dark:border-[#2c3c54] bg-white/70 dark:bg-[#1d2738] hover:bg-white dark:hover:bg-[#253247] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition"
            >
              <RefreshCw className={`w-3 h-3 ${checkingUpdate ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Check Update</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Install Your App window"
              className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-[#243044] cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Version & Integrity Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[#c4d3e6] dark:border-[#2a384d] bg-white/70 dark:bg-[#18202e] text-[11px]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold">{appDisplayName}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-200 dark:bg-[#243044]">
                Installed: v{savedVersion || currentVersion}
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-800 dark:text-sky-300">
                Latest: v{latestVersion}
              </span>
              <span className="text-[10px] text-stone-500 dark:text-stone-400">
                Detected: <strong>{deviceLabel}</strong>
              </span>
            </div>
            {manifestVerified === true && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified manifest
              </span>
            )}
          </div>

          {/* Integrity Error */}
          {lastCheckStatus === 'integrity_error' && (
            <div className="p-3 rounded-xl border border-rose-500/45 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Update manifest verification failed. Refusing to apply unverified update metadata.</span>
            </div>
          )}

          {/* Unsaved Work Protection Warning */}
          {unsavedWorkDetected && (
            <div
              id="install-modal-unsaved-warning"
              className="p-3.5 rounded-xl border border-amber-500/50 bg-amber-500/15 dark:bg-amber-950/40 space-y-2 text-xs"
            >
              <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Active input detected — reload paused to protect your work</span>
              </div>
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                Save or submit your current text first, or confirm below if you are ready to reload safely.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onApplyUpdate(true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                >
                  Reload &amp; Update Anyway
                </button>
                <button
                  type="button"
                  onClick={onDismissUnsavedWarning}
                  className="px-3 py-1.5 rounded-lg bg-white/80 dark:bg-[#243044] text-stone-800 dark:text-stone-200 font-semibold cursor-pointer"
                >
                  Wait
                </button>
              </div>
            </div>
          )}

          {/* Update Available Banner */}
          {visibleUpdate ? (
            <div
              id="install-modal-update-banner"
              className="p-3.5 rounded-xl border border-amber-500/50 bg-amber-500/12 dark:bg-amber-950/35 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <ArrowUpCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      Update Available — v{latestVersion}
                    </div>
                    <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90">
                      {manifest?.releaseTitle || 'A newer version of this app is ready to apply.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    id="install-modal-ack-update-btn"
                    onClick={onAcknowledgeUpdate}
                    className="px-2.5 py-2 rounded-xl border border-amber-500/40 bg-white/60 dark:bg-[#243044] text-stone-800 dark:text-stone-200 text-[11px] font-semibold cursor-pointer"
                  >
                    Later
                  </button>
                  <button
                    type="button"
                    id="install-modal-apply-update-btn"
                    onClick={() => onApplyUpdate(false)}
                    disabled={isUpdating}
                    className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-xs disabled:opacity-60"
                  >
                    {isUpdating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{isUpdating ? 'Updating…' : 'Update Now'}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : lastCheckStatus === 'up_to_date' ? (
            <div className="px-3 py-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Up to date (v{latestVersion}).</span>
            </div>
          ) : lastCheckStatus === 'offline' ? (
            <div className="px-3 py-2 rounded-xl border border-stone-400/40 bg-stone-500/10 text-stone-700 dark:text-stone-300 text-[11px]">
              Offline mode — connect to check for new versions.
            </div>
          ) : null}

          {!pwaSupported && (
            <div className="px-3 py-2 rounded-xl border border-stone-400/40 bg-stone-500/10 text-stone-700 dark:text-stone-300 text-[11px]">
              This browser context does not support direct PWA installation. Use HTTPS in Chrome, Edge, or Safari.
            </div>
          )}

          {installFailed && installError && (
            <div className="p-2.5 rounded-xl border border-rose-400/50 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs">
              Installation failed: {installError}
            </div>
          )}

          {/* 3 Platform Selection Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Choose device platform">
            {(['android', 'iphone', 'system'] as InstallPlatform[]).map((platform) => {
              const meta = platformMeta[platform];
              const isSelected = selectedPlatform === platform;
              const isCurrentDevice =
                (platform === 'android' && isAndroid) ||
                (platform === 'iphone' && isIOS) ||
                (platform === 'system' && !isAndroid && !isIOS);
              const Icon = platform === 'system' ? Monitor : Smartphone;

              return (
                <button
                  key={platform}
                  type="button"
                  id={`install-platform-${platform}-btn`}
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isCompiling}
                  onClick={() => {
                    setSelectedPlatform(platform);
                    setBuildError(null);
                  }}
                  className={`relative p-3.5 rounded-xl border text-left transition cursor-pointer disabled:opacity-60 flex flex-col gap-2 ${
                    isSelected
                      ? meta.accentClass
                      : 'border-[#c4d3e6] dark:border-[#2a384d] bg-white/75 dark:bg-[#18202e] hover:bg-white dark:hover:bg-[#1f293b]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.iconBgClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    {isCurrentDevice && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-stone-900/10 dark:bg-white/10 text-stone-700 dark:text-stone-200">
                        Detected
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold">{meta.title}</div>
                    <div className="text-[10px] text-stone-600 dark:text-stone-400 leading-snug mt-0.5">
                      {meta.badge}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Platform Panel */}
          <div className="p-4 rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white/85 dark:bg-[#18202e] space-y-3.5">
            <div className="min-w-0">
              <h4 className="text-xs font-bold flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>{activeMeta.title} — {activeMeta.subtitle}</span>
              </h4>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                {activeMeta.description}
              </p>
            </div>

            {/* Honest Native Build Status Box */}
            {activeMeta.nativeEntry && (
              <div
                className={`p-3 rounded-xl border text-[11px] space-y-1.5 ${
                  nativeConfigured
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                    : 'border-stone-300 dark:border-[#2c3c54] bg-stone-100/80 dark:bg-[#121925] text-stone-700 dark:text-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>Native Package: {activeMeta.nativeEntry.packageKind}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                      nativeConfigured
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-300/80 dark:bg-[#273449] text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    {nativeConfigured ? 'AVAILABLE' : 'NOT CONFIGURED'}
                  </span>
                </div>
                {!nativeConfigured && activeMeta.nativeEntry.missingRequirements.length > 0 && (
                  <ul className="list-disc list-inside text-[10px] text-stone-600 dark:text-stone-400 space-y-0.5">
                    {activeMeta.nativeEntry.missingRequirements.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {buildError && (
              <div className="p-2.5 rounded-xl border border-rose-400/50 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs">
                {buildError}
              </div>
            )}

            {directInstallMsg && (
              <div className="p-2.5 rounded-xl border border-emerald-400/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{directInstallMsg}</span>
              </div>
            )}

            {/* Compiling Progress */}
            {isCompiling && (
              <div className="p-3 rounded-xl border border-sky-500/35 bg-sky-500/10 space-y-2" id="install-compile-progress">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-sky-800 dark:text-sky-200">
                  <span className="flex items-center gap-1.5 truncate">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span className="truncate">{progressLabel}</span>
                  </span>
                  <span className="font-mono shrink-0">{progressPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-sky-900/15 dark:bg-sky-950 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-600 dark:bg-sky-400 transition-all duration-200"
                    style={{ width: `${Math.min(100, Math.max(4, progressPercent))}%` }}
                  />
                </div>
              </div>
            )}

            {/* Ready Package Box */}
            {activeBuilt && !isCompiling && (
              <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-2" id="install-package-ready">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                  <span className="flex items-center gap-1.5 truncate">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="truncate">{activeBuilt.fileName}</span>
                  </span>
                  <span className="text-[10px] font-mono shrink-0">{formatBytes(activeBuilt.sizeBytes)}</span>
                </div>
                <div className="text-[10px] text-emerald-900/85 dark:text-emerald-300/90">
                  {activeBuilt.summary}
                </div>
              </div>
            )}

            {/* Action Buttons — only show actually supported actions */}
            <div className="flex flex-col sm:flex-row gap-2">
              {isInstallable && selectedPlatform !== 'iphone' && !isInstalled && (
                <button
                  type="button"
                  id="install-modal-direct-pwa-btn"
                  onClick={() => void handleDirectInstall()}
                  disabled={isCompiling || isInstalling}
                  className="flex-1 py-2.5 px-3.5 rounded-xl bg-stone-950 hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-stone-950 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60"
                >
                  {isInstalling ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Download className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isInstalling ? 'Installing…' : 'Install Directly'}</span>
                </button>
              )}

              {nativeConfigured && activeMeta.nativeEntry?.downloadUrl && (
                <a
                  href={activeMeta.nativeEntry.downloadUrl}
                  rel="noopener noreferrer"
                  className={`flex-1 py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-xs ${activeMeta.buttonClass}`}
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download Signed Package</span>
                </a>
              )}

              <button
                type="button"
                id="install-modal-compile-btn"
                onClick={() => void handleCompileAndDownload()}
                disabled={isCompiling}
                className={`flex-1 py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition shadow-xs disabled:opacity-60 ${activeMeta.buttonClass}`}
              >
                {isCompiling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Preparing…</span>
                  </>
                ) : activeBuilt ? (
                  <>
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Download Again</span>
                  </>
                ) : (
                  <>
                    <Package className="w-3.5 h-3.5 shrink-0" />
                    <span>{activeMeta.kitLabel}</span>
                  </>
                )}
              </button>
            </div>

            {/* Platform Instructions */}
            <div className="pt-2 border-t border-[#d4e0ef] dark:border-[#263347] space-y-1.5">
              <div className="text-[11px] font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                {selectedPlatform === 'iphone' && <Share2 className="w-3 h-3 text-sky-600 dark:text-sky-400" />}
                <span>How to install on {activeMeta.title}</span>
              </div>
              <ol className="text-[11px] text-stone-600 dark:text-stone-400 space-y-1 list-decimal list-inside leading-relaxed">
                {activeMeta.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>

          {/* Release Notes */}
          {manifest && manifest.releaseNotes.length > 0 && (
            <div className="p-3.5 rounded-xl border border-[#c4d3e6] dark:border-[#2a384d] bg-white/70 dark:bg-[#18202e] space-y-1.5">
              <div className="text-[11px] font-bold flex items-center justify-between gap-2">
                <span>Release Notes — v{manifest.latestVersion}</span>
                <span className="text-[10px] font-normal text-stone-500">
                  {manifest.releaseTitle}
                </span>
              </div>
              <ul className="text-[11px] text-stone-600 dark:text-stone-400 list-disc list-inside space-y-0.5 leading-relaxed">
                {manifest.releaseNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {hasUpdate && !visibleUpdate && (
            <div className="text-[10px] text-stone-500 dark:text-stone-400 text-center">
              Update v{latestVersion} was acknowledged earlier. Tap{' '}
              <button
                type="button"
                onClick={() => onApplyUpdate(false)}
                className="underline font-semibold text-amber-700 dark:text-amber-400 cursor-pointer"
              >
                Update Now
              </button>{' '}
              whenever you are ready.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
