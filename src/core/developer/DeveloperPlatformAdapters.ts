/**
 * Layer 07: Developer Platform Adapters Subsystem
 *
 * Defines platform capability requirements, toolchain configurations,
 * and compilation boundaries across Web, Android, iOS, Windows, and Node.
 *
 * Explicit Architectural Mandate:
 * Do not claim that an arbitrary compiled package can always be converted
 * directly between platforms. Use platform-native build pipelines where required.
 */

import type {
  PlatformCapabilityRequirements,
  SupportedAppPlatform,
} from '../contracts/developer.js';

export class DeveloperPlatformAdapters {
  private readonly platformSpecs: Map<SupportedAppPlatform, PlatformCapabilityRequirements> = new Map([
    [
      'web',
      {
        platform: 'web',
        requiredToolchains: ['node >= 18', 'vite | webpack | rollup', 'typescript >= 5.0'],
        requiredSdks: ['DOM / ECMAScript standard libraries'],
        signingRequired: false,
        crossCompilationSupported: true,
        directBinaryConversionSupported: false,
        notes: 'Produces static HTML/JS/CSS client-side bundle or SSR container.',
      },
    ],
    [
      'android',
      {
        platform: 'android',
        requiredToolchains: ['JDK >= 17', 'Android SDK Command-Line Tools', 'Gradle >= 8.0'],
        requiredSdks: ['Android SDK API 24+', 'Android Support / Jetpack Compose'],
        signingRequired: true,
        crossCompilationSupported: false,
        directBinaryConversionSupported: false,
        notes:
          'Requires Android Gradle plugin and keystore certificate. Cannot directly convert an arbitrary compiled Web or iOS binary into APK without source recompilation.',
      },
    ],
    [
      'ios',
      {
        platform: 'ios',
        requiredToolchains: ['Xcode >= 15', 'Apple Clang / Swift Compiler', 'CocoaPods | SwiftPM'],
        requiredSdks: ['iOS SDK 16+', 'Apple Developer Frameworks'],
        signingRequired: true,
        crossCompilationSupported: false,
        directBinaryConversionSupported: false,
        notes:
          'Requires macOS host, Xcode toolchain, Apple Developer provisioning profile, and code-signing entitlements.',
      },
    ],
    [
      'windows',
      {
        platform: 'windows',
        requiredToolchains: ['MSVC Compiler | .NET SDK 8.0+', 'Windows App SDK / WinUI 3'],
        requiredSdks: ['Windows 10/11 SDK 19041+'],
        signingRequired: true,
        crossCompilationSupported: false,
        directBinaryConversionSupported: false,
        notes: 'Requires Windows SDK toolchain and certificate signing for MSIX package generation.',
      },
    ],
    [
      'node',
      {
        platform: 'node',
        requiredToolchains: ['Node.js runtime >= 18', 'TypeScript Compiler (tsc)'],
        requiredSdks: ['Node standard runtime modules (fs, path, http, etc.)'],
        signingRequired: false,
        crossCompilationSupported: true,
        directBinaryConversionSupported: false,
        notes: 'Executes natively on Node.js container or serverless environment.',
      },
    ],
    [
      'cross_platform',
      {
        platform: 'cross_platform',
        requiredToolchains: ['React Native CLI | Flutter SDK | Capacitor CLI'],
        requiredSdks: ['Target platform specific SDKs (Android SDK, iOS Xcode, Web)'],
        signingRequired: true,
        crossCompilationSupported: true,
        directBinaryConversionSupported: false,
        notes:
          'Source-level unified framework. Binary packages must be emitted individually through platform-native compilation pipelines.',
      },
    ],
  ]);

  public getSupportedPlatforms(): readonly SupportedAppPlatform[] {
    return Array.from(this.platformSpecs.keys());
  }

  public getPlatformRequirements(platform: SupportedAppPlatform): PlatformCapabilityRequirements {
    const spec = this.platformSpecs.get(platform);
    if (!spec) {
      return {
        platform,
        requiredToolchains: ['generic-build-tools'],
        requiredSdks: ['generic-sdk'],
        signingRequired: false,
        crossCompilationSupported: false,
        directBinaryConversionSupported: false,
        notes: 'Platform capability not officially recognized.',
      };
    }
    return spec;
  }
}
