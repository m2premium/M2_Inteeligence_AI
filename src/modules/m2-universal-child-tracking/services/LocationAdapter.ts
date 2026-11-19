/**
 * GPS Location Adapter for M2 Universal Child Tracking Module
 * Tracks current authorized location, latitude/longitude, accuracy, timestamp,
 * last known location, connectivity status, and authorized location history.
 * Strictly gated by PermissionManager (never activates silently).
 */

import type {
  ConnectivityStatus,
  LocationFix,
  ModuleStorageAdapter,
  TrackingMode,
  TrackingPositionProvider,
} from '../contracts.js';
import type { PermissionManager } from './PermissionManager.js';
import type { LoggingDiagnosticsService } from './LoggingDiagnosticsService.js';

export class LocationAdapter {
  private readonly permissions: PermissionManager;
  private readonly storage: ModuleStorageAdapter;
  private readonly logger: LoggingDiagnosticsService;
  private positionProvider?: TrackingPositionProvider;

  private readonly LAST_KNOWN_KEY = 'last_known_location_v1';
  private lastKnownLocation: LocationFix | null = null;
  private sharingActive = false;
  private watchTimer: ReturnType<typeof setInterval> | null = null;

  constructor(options: {
    permissions: PermissionManager;
    storage: ModuleStorageAdapter;
    logger: LoggingDiagnosticsService;
    positionProvider?: TrackingPositionProvider;
  }) {
    this.permissions = options.permissions;
    this.storage = options.storage;
    this.logger = options.logger;
    this.positionProvider = options.positionProvider;
    this.loadLastKnown();
  }

  private loadLastKnown(): void {
    try {
      const raw = this.storage.getItem(this.LAST_KNOWN_KEY);
      if (raw) {
        this.lastKnownLocation = JSON.parse(raw) as LocationFix;
      }
    } catch {
      this.lastKnownLocation = null;
    }
  }

  public isSharingActive(): boolean {
    return this.sharingActive;
  }

  public getLastKnownLocation(): LocationFix | null {
    return this.lastKnownLocation ? { ...this.lastKnownLocation } : null;
  }

  public setPositionProvider(provider: TrackingPositionProvider): void {
    this.positionProvider = provider;
  }

  /**
   * Captures current authorized location using browser Geolocation API or injected native provider.
   * Refuses capture if explicit consent & permission have not been granted.
   */
  public async captureCurrentLocation(
    mode: TrackingMode,
    connectivityStatus: ConnectivityStatus
  ): Promise<LocationFix> {
    if (!this.permissions.canTrack(mode)) {
      throw new Error(
        `Location capture blocked: '${mode}' permission and explicit user consent are required.`
      );
    }

    if (this.positionProvider) {
      const raw = await this.positionProvider.getCurrentPosition();
      const fix: LocationFix = {
        latitude: raw.latitude,
        longitude: raw.longitude,
        accuracyMeters: raw.accuracyMeters,
        timestamp: raw.timestamp || Date.now(),
        sourceMode: mode,
        connectivityStatus,
        providerSource: raw.providerSource || 'injected_provider',
      };
      this.saveLastKnown(fix);
      return fix;
    }

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 15000,
        });
      });

      const fix: LocationFix = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracyMeters: Math.round(pos.coords.accuracy || 15),
        timestamp: pos.timestamp || Date.now(),
        sourceMode: mode,
        connectivityStatus,
        providerSource: 'browser_geolocation_api',
      };
      this.saveLastKnown(fix);
      return fix;
    }

    throw new Error('No Geolocation API or native position provider available in current runtime.');
  }

  public startPeriodicCapture(
    intervalSeconds: number,
    mode: TrackingMode,
    onCapture: (fix: LocationFix) => Promise<void> | void
  ): void {
    this.stopPeriodicCapture();
    if (!this.permissions.canTrack(mode)) {
      throw new Error('Cannot start periodic location sharing without granted permissions and consent.');
    }
    this.sharingActive = true;
    const ms = Math.max(5000, intervalSeconds * 1000);
    this.watchTimer = setInterval(async () => {
      if (!this.sharingActive) return;
      try {
        const connectivity: ConnectivityStatus =
          typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'online';
        const fix = await this.captureCurrentLocation(mode, connectivity);
        await onCapture(fix);
      } catch (err) {
        this.logger.log('warn', 'LocationAdapter', 'Periodic location capture tick skipped.', {
          reason: err instanceof Error ? err.message : String(err),
        });
      }
    }, ms);
    this.logger.log('info', 'LocationAdapter', `Location sharing active (${mode}, every ${intervalSeconds}s).`);
  }

  public stopPeriodicCapture(): void {
    if (this.watchTimer) {
      clearInterval(this.watchTimer);
      this.watchTimer = null;
    }
    this.sharingActive = false;
  }

  public setSharingActiveFlag(active: boolean): void {
    this.sharingActive = active;
  }

  private saveLastKnown(fix: LocationFix): void {
    this.lastKnownLocation = fix;
    this.storage.setItem(this.LAST_KNOWN_KEY, JSON.stringify(fix));
  }
}
