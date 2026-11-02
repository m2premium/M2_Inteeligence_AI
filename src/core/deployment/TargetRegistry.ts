/**
 * M2 Intelligence AI - Layer 09: Target Device & Environment Registry
 * Manages connected target devices, capability detection, platform/architecture recognition,
 * and device authorization security policies.
 */

import type {
  AuthorizationCredentials,
  DeploymentEnvironmentType,
  DeploymentTargetDevice,
  DeviceCapabilityProfile,
  InstalledAppRecord,
  SupportedDeploymentPlatform,
} from '../contracts/deployment.js';

export class TargetRegistry {
  private readonly devices: Map<string, DeploymentTargetDevice> = new Map();

  constructor() {
    this.seedDefaultTargets();
  }

  /**
   * Seed authorized standard reference devices for multi-platform readiness.
   */
  private seedDefaultTargets(): void {
    const defaultDevices: DeploymentTargetDevice[] = [
      {
        id: 'android-pixel-local',
        name: 'Google Pixel 8 Pro (Local ADB / USB)',
        platform: 'android',
        environmentType: 'local_device',
        connectionState: 'authorized',
        connectionEndpoint: 'adb://127.0.0.1:5555/pixel8pro-usb',
        capabilities: {
          cpuArchitecture: 'arm64',
          osName: 'Android',
          osVersion: '14.0 (Upside Down Cake)',
          apiLevel: 34,
          availableDiskBytes: 42 * 1024 * 1024 * 1024, // 42 GB
          totalDiskBytes: 128 * 1024 * 1024 * 1024,
          totalMemoryBytes: 12 * 1024 * 1024 * 1024,
          availableMemoryBytes: 6.8 * 1024 * 1024 * 1024,
          batteryLevel: 88,
          isCharging: true,
          hasWifi: true,
          hasCellular: true,
          screenResolution: '1344x2992 @ 120Hz',
          supportedAbis: ['arm64-v8a', 'armeabi-v7a'],
          securityFeatures: {
            sandboxEnforced: true,
            developerModeEnabled: true,
            usbDebuggingEnabled: true,
            mdmManaged: false,
            sideloadingAllowed: true,
            biometricsSupported: true,
          },
        },
        isAuthorized: true,
        authorizationFingerprint: 'auth-sha256-pixel-local-78af291d',
        installedApps: [
          {
            appId: 'com.m2.intelligence.master',
            appName: 'M2 AI Master',
            version: '1.0.0',
            versionCode: 100,
            installPath: '/data/app/~~com.m2.intelligence.master-1',
            installTimestamp: Date.now() - 86400000,
            lastHealthyTimestamp: Date.now() - 3600000,
            activeArtifactHash: 'sha256-473386b8473386b8473386b8473386b8',
            appDataPreserved: true,
          },
        ],
        lastSeen: Date.now(),
      },
      {
        id: 'ios-sim-iphone15',
        name: 'iPhone 15 Pro Simulator (iOS Sandbox)',
        platform: 'ios',
        environmentType: 'emulator_simulator',
        connectionState: 'authorized',
        connectionEndpoint: 'xcrun://simctl/device/booted',
        capabilities: {
          cpuArchitecture: 'arm64',
          osName: 'iOS',
          osVersion: '17.2',
          availableDiskBytes: 85 * 1024 * 1024 * 1024,
          totalDiskBytes: 256 * 1024 * 1024 * 1024,
          totalMemoryBytes: 8 * 1024 * 1024 * 1024,
          availableMemoryBytes: 4.5 * 1024 * 1024 * 1024,
          batteryLevel: 100,
          isCharging: true,
          hasWifi: true,
          hasCellular: false,
          screenResolution: '1179x2556 @ 120Hz',
          supportedAbis: ['arm64-apple-darwin'],
          securityFeatures: {
            sandboxEnforced: true,
            developerModeEnabled: true,
            mdmManaged: false,
            sideloadingAllowed: true,
            biometricsSupported: true,
          },
        },
        isAuthorized: true,
        authorizationFingerprint: 'auth-sha256-ios-sim-991bc23e',
        installedApps: [],
        lastSeen: Date.now(),
      },
      {
        id: 'windows-workstation-local',
        name: 'Windows 11 Developer Workstation',
        platform: 'windows',
        environmentType: 'local_device',
        connectionState: 'authorized',
        connectionEndpoint: 'winrm://localhost:5985/local-deploy',
        capabilities: {
          cpuArchitecture: 'x86_64',
          osName: 'Microsoft Windows 11 Pro',
          osVersion: '10.0.22631 (23H2)',
          availableDiskBytes: 240 * 1024 * 1024 * 1024,
          totalDiskBytes: 1024 * 1024 * 1024 * 1024,
          totalMemoryBytes: 32 * 1024 * 1024 * 1024,
          availableMemoryBytes: 18.2 * 1024 * 1024 * 1024,
          hasWifi: true,
          screenResolution: '3840x2160 @ 144Hz',
          supportedAbis: ['x86_64', 'x86'],
          securityFeatures: {
            sandboxEnforced: true,
            developerModeEnabled: true,
            mdmManaged: false,
            sideloadingAllowed: true,
            biometricsSupported: true,
          },
        },
        isAuthorized: true,
        authorizationFingerprint: 'auth-sha256-win-dev-55cda109',
        installedApps: [
          {
            appId: 'M2Intelligence.WindowsMaster',
            appName: 'M2 AI Master Windows',
            version: '1.0.0',
            versionCode: 100,
            installPath: 'C:\\Program Files\\WindowsApps\\M2Intelligence.WindowsMaster_1.0.0.0_x64',
            installTimestamp: Date.now() - 172800000,
            lastHealthyTimestamp: Date.now() - 7200000,
            activeArtifactHash: 'sha256-win-msix-100-baseline',
            appDataPreserved: true,
          },
        ],
        lastSeen: Date.now(),
      },
      {
        id: 'web-pwa-edge-host',
        name: 'Web & PWA Edge Host (Production CDN / Service Worker)',
        platform: 'web',
        environmentType: 'cloud_host',
        connectionState: 'authorized',
        connectionEndpoint: 'https://m2-intelligence.local:3000',
        capabilities: {
          cpuArchitecture: 'universal',
          osName: 'Modern Web / Chromium & WebKit Runtime',
          osVersion: 'ESNext / PWA Spec Level 2',
          availableDiskBytes: 50 * 1024 * 1024 * 1024,
          totalDiskBytes: 100 * 1024 * 1024 * 1024,
          totalMemoryBytes: 16 * 1024 * 1024 * 1024,
          availableMemoryBytes: 12 * 1024 * 1024 * 1024,
          hasWifi: true,
          supportedAbis: ['wasm32', 'js'],
          securityFeatures: {
            sandboxEnforced: true,
            developerModeEnabled: true,
            mdmManaged: false,
            sideloadingAllowed: true,
            biometricsSupported: true,
          },
        },
        isAuthorized: true,
        authorizationFingerprint: 'auth-sha256-web-pwa-66778899',
        installedApps: [
          {
            appId: 'm2-web-pwa-instance',
            appName: 'M2 AI Master Web PWA',
            version: '1.0.0',
            installPath: '/pwa/v1.0.0',
            installTimestamp: Date.now() - 43200000,
            lastHealthyTimestamp: Date.now(),
            activeArtifactHash: 'sha256-web-pwa-100-active',
            appDataPreserved: true,
          },
        ],
        lastSeen: Date.now(),
      },
      {
        id: 'vehicle-car-automotive-control',
        name: 'Connected Vehicle / Automotive Control Node (AAOS / Telematics ECU)',
        platform: 'android',
        environmentType: 'remote_device',
        connectionState: 'authorized',
        connectionEndpoint: 'canbus://192.168.10.42:35500/vehicle-telematics-node',
        capabilities: {
          cpuArchitecture: 'arm64',
          osName: 'Android Automotive OS 14 / Tesla In-Vehicle OS',
          osVersion: '14.0-AAOS-v2.8',
          apiLevel: 34,
          availableDiskBytes: 64 * 1024 * 1024 * 1024,
          totalDiskBytes: 128 * 1024 * 1024 * 1024,
          totalMemoryBytes: 16 * 1024 * 1024 * 1024,
          availableMemoryBytes: 9.4 * 1024 * 1024 * 1024,
          batteryLevel: 94,
          isCharging: true,
          hasWifi: true,
          hasCellular: true,
          screenResolution: '2560x1600 In-Vehicle Display + HUD',
          supportedAbis: ['arm64-v8a'],
          securityFeatures: {
            sandboxEnforced: true,
            developerModeEnabled: true,
            usbDebuggingEnabled: true,
            mdmManaged: true,
            sideloadingAllowed: true,
            biometricsSupported: true,
          },
        },
        isAuthorized: true,
        authorizationFingerprint: 'auth-sha256-car-telematics-9f82d1c',
        installedApps: [
          {
            appId: 'com.m2.intelligence.automotive',
            appName: 'M2 Co-Pilot & Vehicle Telematics',
            version: '1.2.0',
            versionCode: 120,
            installPath: '/system/priv-app/M2Automotive',
            installTimestamp: Date.now() - 172800000,
            lastHealthyTimestamp: Date.now() - 120000,
            activeArtifactHash: 'sha256-veh8491c94028bc1829e18a0',
            appDataPreserved: true,
          },
        ],
        lastSeen: Date.now(),
      },
    ];

    for (const dev of defaultDevices) {
      this.devices.set(dev.id, dev);
    }
  }

  public getAllDevices(): readonly DeploymentTargetDevice[] {
    return Array.from(this.devices.values());
  }

  public getDevice(id: string): DeploymentTargetDevice | undefined {
    return this.devices.get(id);
  }

  public registerDevice(device: DeploymentTargetDevice): void {
    this.devices.set(device.id, device);
  }

  public async scanForDevices(platform?: SupportedDeploymentPlatform): Promise<readonly DeploymentTargetDevice[]> {
    const all = Array.from(this.devices.values());
    if (!platform) {
      return all;
    }
    return all.filter((d) => d.platform === platform);
  }

  public async authorizeDevice(deviceId: string, credentials: AuthorizationCredentials): Promise<boolean> {
    const device = this.devices.get(deviceId);
    if (!device) {
      throw new Error(`Device '${deviceId}' not found in registry.`);
    }

    if (!credentials.operatorId) {
      throw new Error('Device authorization requires a valid operator ID.');
    }

    const updated: DeploymentTargetDevice = {
      ...device,
      isAuthorized: true,
      connectionState: 'authorized',
      authorizationFingerprint: `auth-sha256-${deviceId}-${Date.now().toString(16)}`,
      lastSeen: Date.now(),
    };

    this.devices.set(deviceId, updated);
    return true;
  }

  public updateInstalledApp(deviceId: string, appRecord: InstalledAppRecord): void {
    const device = this.devices.get(deviceId);
    if (!device) return;

    const existingIdx = device.installedApps.findIndex((a) => a.appId === appRecord.appId);
    const updatedApps = [...device.installedApps];

    if (existingIdx >= 0) {
      updatedApps[existingIdx] = appRecord;
    } else {
      updatedApps.push(appRecord);
    }

    const updatedDevice: DeploymentTargetDevice = {
      ...device,
      installedApps: updatedApps,
      lastSeen: Date.now(),
    };

    this.devices.set(deviceId, updatedDevice);
  }

  public removeInstalledApp(deviceId: string, appId: string): void {
    const device = this.devices.get(deviceId);
    if (!device) return;

    const updatedApps = device.installedApps.filter((a) => a.appId !== appId);
    const updatedDevice: DeploymentTargetDevice = {
      ...device,
      installedApps: updatedApps,
      lastSeen: Date.now(),
    };

    this.devices.set(deviceId, updatedDevice);
  }
}
