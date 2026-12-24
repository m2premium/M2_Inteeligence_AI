import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpCircle, CheckCircle2, Download, Loader2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.js';
import { InstallAppModal } from './InstallAppModal.js';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full' | 'nav';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const hook = usePWAInstall();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // In the compact top header, only surface when installable, iOS, or an unacknowledged update is ready.
  // In the bottom nav bar and Settings, always keep the single Install App entry visible.
  if (
    variant === 'compact' &&
    !hook.visibleUpdate &&
    (hook.isInstalled || (!hook.isInstallable && !hook.isIOS))
  ) {
    return null;
  }

  const buttonId =
    variant === 'nav'
      ? 'navbar-install-app-btn'
      : variant === 'full'
        ? 'settings-pwa-install-btn'
        : 'header-pwa-install-btn';

  // Prioritize Update first whenever a newer unacknowledged version is ready, then fall back to Installed / Install App
  const labelText = hook.isUpdating
    ? 'Updating...'
    : hook.visibleUpdate
      ? `Update v${hook.latestVersion}`
      : hook.isInstalled
        ? 'Installed'
        : 'Install App';

  const baseClassName =
    variant === 'nav'
      ? hook.visibleUpdate
        ? 'm2-skin-card relative w-full py-2 px-3 rounded-xl border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs'
        : hook.isInstalled
          ? 'm2-skin-card relative w-full py-2 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs'
          : 'm2-skin-card relative w-full py-2 px-3 rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-900 dark:text-sky-200 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs'
      : variant === 'full'
        ? hook.visibleUpdate
          ? 'relative w-full py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs'
          : 'relative w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs'
        : hook.visibleUpdate
          ? 'relative p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 min-h-[34px] sm:min-h-[36px] shrink-0'
          : 'relative p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 min-h-[34px] sm:min-h-[36px] shrink-0';

  const modalNode = isModalOpen ? (
    <InstallAppModal
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      installState={hook.installState}
      isInstallable={hook.isInstallable}
      isInstalled={hook.isInstalled}
      isInstalling={hook.isInstalling}
      installFailed={hook.installFailed}
      installError={hook.installError}
      isUpdating={hook.isUpdating}
      isIOS={hook.isIOS}
      isAndroid={hook.isAndroid}
      desktopOS={hook.desktopOS}
      deviceLabel={hook.deviceLabel}
      pwaSupported={hook.pwaSupported}
      hasUpdate={hook.hasUpdate}
      visibleUpdate={hook.visibleUpdate}
      currentVersion={hook.currentVersion}
      savedVersion={hook.savedVersion}
      latestVersion={hook.latestVersion}
      manifest={hook.manifest}
      manifestVerified={hook.manifestVerified}
      platformStatus={hook.platformStatus}
      checkingUpdate={hook.checkingUpdate}
      lastCheckStatus={hook.lastCheckStatus}
      unsavedWorkDetected={hook.unsavedWorkDetected}
      onInstallDirect={hook.install}
      onCheckForUpdates={hook.checkForUpdates}
      onApplyUpdate={hook.applyUpdate}
      onAcknowledgeUpdate={hook.acknowledgeUpdate}
      onDismissUnsavedWarning={hook.dismissUnsavedWarning}
    />
  ) : null;

  return (
    <>
      <button
        type="button"
        id={buttonId}
        onClick={() => setIsModalOpen(true)}
        title={
          hook.visibleUpdate
            ? `Update Available (v${hook.latestVersion}) — tap to update first or install`
            : hook.isInstalled
              ? 'Installed — tap to check updates or download for another device'
              : 'Install App for Android, iPhone/iPad, or Computer'
        }
        aria-label={
          hook.visibleUpdate
            ? `Update Available v${hook.latestVersion} — open update and install menu`
            : labelText
        }
        className={baseClassName}
      >
        {hook.isUpdating ? (
          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
        ) : hook.visibleUpdate ? (
          <ArrowUpCircle
            className={`w-3.5 h-3.5 shrink-0 ${
              variant === 'nav' ? 'text-amber-600 dark:text-amber-300' : 'text-white'
            }`}
          />
        ) : hook.isInstalled && variant === 'nav' ? (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className={variant === 'compact' ? 'hidden md:inline' : ''}>{labelText}</span>

        {hook.visibleUpdate && variant !== 'compact' && (
          <span
            className={`ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide shrink-0 ${
              variant === 'nav'
                ? 'bg-amber-600 text-white'
                : 'bg-white text-amber-700'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                variant === 'nav' ? 'bg-white' : 'bg-amber-600'
              }`}
            />
            {hook.isInstalled ? 'Update' : 'Update / Install'}
          </span>
        )}
        {hook.visibleUpdate && variant === 'compact' && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-300 ring-2 ring-white dark:ring-stone-900 animate-pulse"
          />
        )}
      </button>

      {modalNode && typeof document !== 'undefined' ? createPortal(modalNode, document.body) : null}
    </>
  );
};
