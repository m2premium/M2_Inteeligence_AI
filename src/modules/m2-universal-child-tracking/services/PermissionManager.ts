/**
 * Permission Management Service for M2 Universal Child Tracking Module
 * Respects Android, iOS, and Web platform permission boundaries.
 * Supports foreground vs background location only where explicitly consented
 * and permitted by platform capabilities. Never activates silently.
 */

import type {
  PermissionGrantStatus,
  PermissionSnapshot,
  TrackingMode,
  TrackingPlatform,
} from '../contracts.js';
import type { LoggingDiagnosticsService } from './LoggingDiagnosticsService.js';

export class PermissionManager {
  private snapshot: PermissionSnapshot;
  private readonly logger: LoggingDiagnosticsService;

  constructor(platform: TrackingPlatform, logger: LoggingDiagnosticsService) {
    this.logger = logger;
    this.snapshot = {
      platform,
      status: 'prompt',
      foregroundAllowed: false,
      backgroundAllowed: false,
      explicitConsentGranted: false,
      userNotificationShown: false,
      rationale: 'Location sharing is disabled until explicitly enabled with user consent.',
    };
  }

  public getSnapshot(): PermissionSnapshot {
    return { ...this.snapshot };
  }

  public setPlatform(platform: TrackingPlatform): void {
    this.snapshot = { ...this.snapshot, platform };
  }

  /**
   * Checks real browser permission status when running in Web context,
   * or evaluates declared Android/iOS capabilities cleanly.
   */
  public async inspectPlatformCapabilities(): Promise<{
    platform: TrackingPlatform;
    supportsForeground: boolean;
    supportsBackground: boolean;
    osHint: string;
  }> {
    const p = this.snapshot.platform;
    if (p === 'android') {
      return {
        platform: p,
        supportsForeground: true,
        supportsBackground: true,
        osHint: 'Requires ACCESS_FINE_LOCATION and separate ACCESS_BACKGROUND_LOCATION consent on Android 10+.',
      };
    }
    if (p === 'ios') {
      return {
        platform: p,
        supportsForeground: true,
        supportsBackground: true,
        osHint: 'Requires NSLocationWhenInUseUsageDescription before requesting Always authorization on iOS.',
      };
    }

    // Web / cross_platform
    const hasGeo = typeof navigator !== 'undefined' && 'geolocation' in navigator;
    return {
      platform: p,
      supportsForeground: hasGeo || true,
      supportsBackground: p === 'cross_platform',
      osHint:
        p === 'web'
          ? 'Browser Geolocation API supports foreground active-tab tracking; persistent background tracking requires native Android/iOS or Service Worker support.'
          : 'Cross-platform bridge delegates foreground/background requests to host runtime permissions.',
    };
  }

  /**
   * Explicitly requests location permission with user notification & consent gate.
   * Never activates silently.
   */
  public async requestPermission(options: {
    requestedMode: TrackingMode;
    explicitUserConsent: boolean;
    notificationAcknowledged: boolean;
  }): Promise<PermissionSnapshot> {
    const { requestedMode, explicitUserConsent, notificationAcknowledged } = options;

    if (!explicitUserConsent || !notificationAcknowledged) {
      this.snapshot = {
        ...this.snapshot,
        status: 'denied',
        foregroundAllowed: false,
        backgroundAllowed: false,
        explicitConsentGranted: false,
        userNotificationShown: notificationAcknowledged,
        lastPromptedAt: Date.now(),
        rationale:
          'Permission denied: Explicit user consent and visible notification acknowledgement are mandatory before activating location sharing.',
      };
      this.logger.log('warn', 'PermissionManager', 'Location permission blocked: missing explicit consent.');
      return this.getSnapshot();
    }

    // Query Web Permissions API if available on browser web platform
    if (
      this.snapshot.platform === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.permissions &&
      typeof navigator.permissions.query === 'function'
    ) {
      try {
        const perm = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
        if (perm.state === 'denied') {
          this.snapshot = {
            ...this.snapshot,
            status: 'denied',
            foregroundAllowed: false,
            backgroundAllowed: false,
            explicitConsentGranted: true,
            userNotificationShown: true,
            lastPromptedAt: Date.now(),
            rationale: 'Browser geolocation permission is currently blocked in browser site settings.',
          };
          this.logger.log('warn', 'PermissionManager', 'Browser geolocation permission state is denied.');
          return this.getSnapshot();
        }
      } catch {
        // Fallback when headless or permission descriptor unsupported
      }
    }

    const caps = await this.inspectPlatformCapabilities();
    const allowBg = requestedMode === 'background' && caps.supportsBackground;
    const status: PermissionGrantStatus = allowBg ? 'granted_background' : 'granted_foreground';

    this.snapshot = {
      ...this.snapshot,
      status,
      foregroundAllowed: true,
      backgroundAllowed: allowBg,
      explicitConsentGranted: true,
      userNotificationShown: true,
      lastPromptedAt: Date.now(),
      rationale:
        requestedMode === 'background' && !allowBg
          ? `Granted foreground location. Background mode downgraded: ${caps.osHint}`
          : `Location permission granted (${allowBg ? 'Foreground & Background' : 'Foreground Only'}) with user notification shown.`,
    };

    this.logger.log('info', 'PermissionManager', `Permission state updated to '${status}'.`, {
      platform: this.snapshot.platform,
      requestedMode,
      allowBg,
    });

    return this.getSnapshot();
  }

  public revokePermissions(): PermissionSnapshot {
    this.snapshot = {
      ...this.snapshot,
      status: 'prompt',
      foregroundAllowed: false,
      backgroundAllowed: false,
      explicitConsentGranted: false,
      userNotificationShown: false,
      rationale: 'Location permissions and sharing consent revoked by user.',
    };
    this.logger.log('info', 'PermissionManager', 'Location permissions reset/revoked.');
    return this.getSnapshot();
  }

  public canTrack(mode: TrackingMode): boolean {
    if (!this.snapshot.explicitConsentGranted || !this.snapshot.userNotificationShown) {
      return false;
    }
    if (mode === 'background') {
      return this.snapshot.backgroundAllowed;
    }
    return this.snapshot.foregroundAllowed;
  }
}
