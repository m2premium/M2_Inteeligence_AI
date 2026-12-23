import { useCallback, useEffect, useRef, useState } from 'react';
import {
  compareVersions,
  deriveInstallState,
  detectDevicePlatform,
  verifyManifestIntegrity,
  type DesktopOS,
  type InstallState,
  type NativePlatformEntry,
  type SignedUpdateManifest,
} from '../lib/installUpdateCore.js';

export const APP_VERSION = '2.3.0';
const SAVED_VERSION_KEY = 'm2_installed_app_version_v1';
const ACK_UPDATE_VERSION_KEY = 'm2_ack_update_version_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PlatformBuildStatusMap {
  android: NativePlatformEntry;
  ios: NativePlatformEntry;
  desktop: NativePlatformEntry;
}

function readStorage(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore quota / privacy errors
  }
}

function hasUnsavedActiveWork(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement;
  if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) {
    const val = (active as HTMLInputElement | HTMLTextAreaElement).value || '';
    if (val.trim().length > 0) return true;
  }
  return false;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [installFailed, setInstallFailed] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [desktopOS, setDesktopOS] = useState<DesktopOS>('unknown');
  const [deviceLabel, setDeviceLabel] = useState('Computer');
  const [swUpdateReady, setSwUpdateReady] = useState(false);
  const [manifest, setManifest] = useState<SignedUpdateManifest | null>(null);
  const [manifestVerified, setManifestVerified] = useState<boolean | null>(null);
  const [platformStatus, setPlatformStatus] = useState<PlatformBuildStatusMap | null>(null);
  const [versionUpdateAvailable, setVersionUpdateAvailable] = useState(false);
  const [updateAcknowledged, setUpdateAcknowledged] = useState(false);
  const [savedVersion, setSavedVersion] = useState<string>(APP_VERSION);
  const [latestVersion, setLatestVersion] = useState<string>(APP_VERSION);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [lastCheckStatus, setLastCheckStatus] = useState<
    'idle' | 'up_to_date' | 'update_found' | 'offline' | 'integrity_error'
  >('idle');
  const [unsavedWorkDetected, setUnsavedWorkDetected] = useState(false);
  const [pwaSupported, setPwaSupported] = useState(true);

  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  const syncWithManifest = useCallback(async () => {
    try {
      const [manifestRes, statusRes] = await Promise.all([
        fetch('/api/app/update-manifest', { cache: 'no-store' }),
        fetch('/api/app/platform-status', { cache: 'no-store' }),
      ]);

      if (statusRes.ok) {
        const statusData = await statusRes.json();
        if (statusData?.platforms) {
          setPlatformStatus(statusData.platforms as PlatformBuildStatusMap);
        }
      }

      if (!manifestRes.ok) return false;
      const manifestData = await manifestRes.json();
      const verification = await verifyManifestIntegrity(manifestData?.manifest);
      if (!verification.valid || !verification.manifest) {
        setManifestVerified(false);
        setLastCheckStatus('integrity_error');
        return false;
      }

      const verified = verification.manifest;
      setManifest(verified);
      setManifestVerified(true);
      setLatestVersion(verified.latestVersion);

      const installedVer = readStorage(SAVED_VERSION_KEY) || APP_VERSION;
      const ackVer = readStorage(ACK_UPDATE_VERSION_KEY);
      const newerThanInstalled = compareVersions(verified.latestVersion, installedVer) > 0;
      const newerThanLocal = compareVersions(APP_VERSION, installedVer) > 0;
      const updateExists = newerThanInstalled || newerThanLocal;

      setVersionUpdateAvailable(updateExists);
      setUpdateAcknowledged(Boolean(updateExists && ackVer === verified.latestVersion));
      return updateExists;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const detected = detectDevicePlatform();
    setIsIOS(detected.isIOS);
    setIsAndroid(detected.isAndroid);
    setDesktopOS(detected.desktopOS);
    setDeviceLabel(detected.label);
    setPwaSupported(
      typeof window !== 'undefined' &&
        ('serviceWorker' in navigator || detected.isIOS) &&
        (window.isSecureContext || window.location.hostname === 'localhost')
    );

    const existingSaved = readStorage(SAVED_VERSION_KEY);
    if (!existingSaved) {
      writeStorage(SAVED_VERSION_KEY, APP_VERSION);
      setSavedVersion(APP_VERSION);
    } else if (compareVersions(APP_VERSION, existingSaved) > 0) {
      setSavedVersion(existingSaved);
      setVersionUpdateAvailable(true);
      setUpdateAcknowledged(readStorage(ACK_UPDATE_VERSION_KEY) === APP_VERSION);
    } else {
      setSavedVersion(existingSaved);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setInstallFailed(false);
      setInstallError(null);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstalling(false);
      setDeferredPrompt(null);
      writeStorage(SAVED_VERSION_KEY, APP_VERSION);
      setSavedVersion(APP_VERSION);
      setVersionUpdateAvailable(false);
      setUpdateAcknowledged(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Fetch authoritative update manifest & platform build readiness
    void syncWithManifest();

    // Real Service Worker update detection (never auto-reloads mid-work)
    let cleanupSw: (() => void) | undefined;
    if ('serviceWorker' in navigator) {
      const wireRegistration = (reg: ServiceWorkerRegistration) => {
        registrationRef.current = reg;
        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorkerRef.current = reg.waiting;
          setSwUpdateReady(true);
        }

        const handleUpdateFound = () => {
          const installing = reg.installing;
          if (!installing) return;
          const handleStateChange = () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorkerRef.current = installing;
              setSwUpdateReady(true);
              setUpdateAcknowledged(false);
              setLastCheckStatus('update_found');
            }
          };
          installing.addEventListener('statechange', handleStateChange);
        };

        reg.addEventListener('updatefound', handleUpdateFound);
        return () => reg.removeEventListener('updatefound', handleUpdateFound);
      };

      let removeUpdateFound: (() => void) | undefined;
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (!reg) return;
          removeUpdateFound = wireRegistration(reg);
          void reg.update().catch(() => {});
        })
        .catch(() => {});

      cleanupSw = () => {
        removeUpdateFound?.();
      };
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      cleanupSw?.();
    };
  }, [syncWithManifest]);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    setIsInstalling(true);
    setInstallFailed(false);
    setInstallError(null);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        writeStorage(SAVED_VERSION_KEY, latestVersion || APP_VERSION);
        setSavedVersion(latestVersion || APP_VERSION);
        setVersionUpdateAvailable(false);
        return true;
      }
      return false;
    } catch (err) {
      setInstallFailed(true);
      setInstallError(err instanceof Error ? err.message : 'Installation could not be completed.');
      return false;
    } finally {
      setIsInstalling(false);
    }
  }, [deferredPrompt, latestVersion]);

  const checkForUpdates = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setLastCheckStatus('offline');
        return false;
      }

      let found = await syncWithManifest();
      if ('serviceWorker' in navigator) {
        const reg = registrationRef.current ?? (await navigator.serviceWorker.getRegistration());
        if (reg) {
          registrationRef.current = reg;
          await reg.update();
          if (reg.waiting && navigator.serviceWorker.controller) {
            waitingWorkerRef.current = reg.waiting;
            setSwUpdateReady(true);
            found = true;
          }
        }
      }

      setLastCheckStatus((prev) =>
        prev === 'integrity_error' ? prev : found ? 'update_found' : 'up_to_date'
      );
      return found;
    } catch {
      setLastCheckStatus('up_to_date');
      return false;
    } finally {
      setCheckingUpdate(false);
    }
  }, [syncWithManifest]);

  const acknowledgeUpdate = useCallback(() => {
    const versionToAck = latestVersion || APP_VERSION;
    writeStorage(ACK_UPDATE_VERSION_KEY, versionToAck);
    setUpdateAcknowledged(true);
  }, [latestVersion]);

  const applyUpdate = useCallback(
    (force = false) => {
      if (!force && hasUnsavedActiveWork()) {
        setUnsavedWorkDetected(true);
        return false;
      }
      setUnsavedWorkDetected(false);
      setIsUpdating(true);

      const targetVersion = latestVersion || APP_VERSION;
      writeStorage(SAVED_VERSION_KEY, targetVersion);
      writeStorage(ACK_UPDATE_VERSION_KEY, targetVersion);
      setSavedVersion(targetVersion);
      setVersionUpdateAvailable(false);
      setUpdateAcknowledged(false);

      const waiting = waitingWorkerRef.current ?? registrationRef.current?.waiting ?? null;
      if (waiting) {
        waiting.postMessage({ type: 'SKIP_WAITING' });
        window.setTimeout(() => {
          window.location.reload();
        }, 700);
        return true;
      }

      window.setTimeout(() => {
        window.location.reload();
      }, 250);
      return true;
    },
    [latestVersion]
  );

  const hasUpdate = swUpdateReady || versionUpdateAvailable;
  const visibleUpdate = hasUpdate && !updateAcknowledged;

  const installState: InstallState = deriveInstallState({
    isInstalling: isInstalling || isUpdating,
    installFailed,
    isInstalled,
    hasUpdate,
    updateAcknowledged,
    isInstallable: Boolean(deferredPrompt),
    isIOS,
    pwaSupported,
  });

  return {
    installState,
    isInstallable: Boolean(deferredPrompt),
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
    updateAcknowledged,
    swUpdateReady,
    versionUpdateAvailable,
    currentVersion: APP_VERSION,
    savedVersion,
    latestVersion,
    manifest,
    manifestVerified,
    platformStatus,
    checkingUpdate,
    lastCheckStatus,
    unsavedWorkDetected,
    install,
    checkForUpdates,
    applyUpdate,
    acknowledgeUpdate,
    dismissUnsavedWarning: () => setUnsavedWorkDetected(false),
  };
}
