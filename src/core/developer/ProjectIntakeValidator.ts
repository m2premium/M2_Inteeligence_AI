/**
 * Layer 07: Project / Package Intake and Validation Subsystem
 *
 * Validates software projects and application packages, detects platforms,
 * parses manifests (package.json, AndroidManifest.xml, Info.plist, appxmanifest),
 * and verifies project integrity.
 */

import type {
  ProjectPackageInput,
  ProjectValidationResult,
  ManifestMetadata,
  SupportedAppPlatform,
} from '../contracts/developer.js';

export class ProjectIntakeValidator {
  public validate(input: ProjectPackageInput): ProjectValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!input.projectId || input.projectId.trim() === '') {
      errors.push('Project ID is required and cannot be empty.');
    }

    if (!input.name || input.name.trim() === '') {
      errors.push('Project name is required.');
    }

    if (!input.files || input.files.length === 0) {
      errors.push('Project package must contain at least one source file.');
      return {
        valid: false,
        detectedPlatform: input.targetPlatform || 'web',
        fileCount: 0,
        totalSizeBytes: 0,
        errors,
        warnings,
      };
    }

    // Check for empty or invalid paths
    let totalSizeBytes = 0;
    const pathSet = new Set<string>();

    for (const file of input.files) {
      if (!file.path || file.path.trim() === '') {
        errors.push('Encountered source file with empty path.');
      } else if (pathSet.has(file.path)) {
        errors.push(`Duplicate file path detected: ${file.path}`);
      } else {
        pathSet.add(file.path);
      }

      totalSizeBytes += file.sizeBytes || file.content?.length || 0;
    }

    // Detect Platform & Framework from Manifest & File Layout
    const manifest = this.extractManifest(input);
    const detectedPlatform = this.detectPlatform(input, manifest);
    const detectedFramework = this.detectFramework(input, manifest);

    // Platform validation checks
    if (input.targetPlatform && input.targetPlatform !== detectedPlatform && detectedPlatform !== 'cross_platform') {
      warnings.push(
        `Target platform declared as '${input.targetPlatform}' but file structure and manifest indicate '${detectedPlatform}'.`
      );
    }

    if (!manifest && detectedPlatform !== 'cross_platform') {
      warnings.push(`No standard platform manifest found for ${detectedPlatform} application.`);
    }

    return {
      valid: errors.length === 0,
      detectedPlatform,
      detectedFramework,
      manifest,
      fileCount: input.files.length,
      totalSizeBytes,
      errors,
      warnings,
    };
  }

  public extractManifest(input: ProjectPackageInput): ManifestMetadata | undefined {
    // 1. Web / Node: package.json
    const packageJsonFile = input.files.find(
      (f) => f.path === 'package.json' || f.path.endsWith('/package.json')
    );
    if (packageJsonFile) {
      try {
        const parsed = JSON.parse(packageJsonFile.content);
        return {
          applicationId: parsed.name || input.name,
          name: parsed.name || input.name,
          version: parsed.version || '1.0.0',
          permissions: [],
          dependencies: parsed.dependencies || {},
          devDependencies: parsed.devDependencies || {},
          entryPoint: parsed.main || parsed.module || 'src/index.ts',
          buildConfig: parsed.scripts || {},
        };
      } catch {
        // Invalid JSON in package.json
      }
    }

    // 2. Android: AndroidManifest.xml
    const androidManifest = input.files.find(
      (f) => f.path.includes('AndroidManifest.xml')
    );
    if (androidManifest) {
      const content = androidManifest.content;
      const pkgMatch = content.match(/package="([^"]+)"/);
      const permMatches = Array.from(content.matchAll(/android:name="android\.permission\.([^"]+)"/g)).map(
        (m) => m[1]
      );
      return {
        applicationId: pkgMatch ? pkgMatch[1] : `com.m2.${input.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        name: input.name,
        version: '1.0.0',
        versionCode: 1,
        minSdkVersion: '24',
        targetSdkVersion: '34',
        permissions: permMatches,
        dependencies: {},
        entryPoint: 'MainActivity',
      };
    }

    // 3. iOS: Info.plist
    const infoPlist = input.files.find((f) => f.path.includes('Info.plist'));
    if (infoPlist) {
      const content = infoPlist.content;
      const bundleIdMatch = content.match(/<key>CFBundleIdentifier<\/key>\s*<string>([^<]+)<\/string>/);
      return {
        applicationId: bundleIdMatch ? bundleIdMatch[1] : `com.m2.ios.${input.name.toLowerCase()}`,
        name: input.name,
        version: '1.0.0',
        permissions: [],
        dependencies: {},
        entryPoint: 'AppDelegate.swift',
      };
    }

    // 4. Windows: Package.appxmanifest
    const windowsManifest = input.files.find((f) => f.path.includes('.appxmanifest'));
    if (windowsManifest) {
      return {
        applicationId: `M2.Windows.${input.name}`,
        name: input.name,
        version: '1.0.0.0',
        permissions: ['internetClient'],
        dependencies: {},
        entryPoint: 'App.xaml.cs',
      };
    }

    return undefined;
  }

  private detectPlatform(input: ProjectPackageInput, manifest?: ManifestMetadata): SupportedAppPlatform {
    if (input.targetPlatform) return input.targetPlatform;

    const filePaths = input.files.map((f) => f.path);

    if (filePaths.some((p) => p.includes('AndroidManifest.xml') || p.endsWith('.kt') || p.endsWith('.java'))) {
      return 'android';
    }

    if (filePaths.some((p) => p.includes('Info.plist') || p.endsWith('.swift') || p.endsWith('.xcodeproj'))) {
      return 'ios';
    }

    if (filePaths.some((p) => p.includes('.appxmanifest') || p.endsWith('.csproj') || p.endsWith('.xaml'))) {
      return 'windows';
    }

    if (filePaths.some((p) => p === 'package.json' || p.endsWith('/package.json'))) {
      if (manifest?.dependencies?.['react-native']) return 'cross_platform';
      if (manifest?.dependencies?.['electron']) return 'windows';
      return 'web';
    }

    return 'cross_platform';
  }

  private detectFramework(input: ProjectPackageInput, manifest?: ManifestMetadata): string | undefined {
    const deps = { ...(manifest?.dependencies || {}), ...(manifest?.devDependencies || {}) };

    if (deps['react']) return 'React';
    if (deps['vue']) return 'Vue.js';
    if (deps['@angular/core']) return 'Angular';
    if (deps['svelte']) return 'Svelte';
    if (deps['next']) return 'Next.js';
    if (deps['express']) return 'Express';
    if (deps['react-native']) return 'React Native';

    const paths = input.files.map((f) => f.path);
    if (paths.some((p) => p.endsWith('.kt'))) return 'Android Compose / Kotlin';
    if (paths.some((p) => p.endsWith('.swift'))) return 'SwiftUI / iOS';
    if (paths.some((p) => p.endsWith('.cs'))) return '.NET / WinUI';

    return undefined;
  }
}
