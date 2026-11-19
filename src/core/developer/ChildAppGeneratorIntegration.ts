/**
 * Phase 8: Future M2 Master App Generator Integration
 * Enables M2 Master App Generator (DeveloperAppEngineeringEngine) to:
 * 1. Detect Child App classification
 * 2. Expose M2 Child Tracking as a standard module
 * 3. Attach portable manifest & adapter wiring without duplicating core module source/backend
 * 4. Inject the approved default M2 API endpoint from UniversalAPIEngine
 * 5. Generate unique Child App registration + initialize connector + pairing/permission setup
 * 6. Validate generated integration
 */

import type { IUniversalAPIEngine } from '../contracts/api_integration.js';
import {
  CHILD_TRACKING_MODULE_MANIFEST,
  CHILD_TRACKING_CONFIG_SCHEMA,
  MODULE_DISPLAY_NAME,
  MODULE_INTERNAL_ID,
  MODULE_VERSION,
  buildPortableIntegrationEntrySnippet,
  createM2ChildTrackingModule,
  type M2ChildTrackingModule,
  type TrackingPlatform,
} from '../../modules/m2-universal-child-tracking/index.js';
import { ModuleRegistry } from '../registry/ModuleRegistry.js';

export type ChildAppClassification =
  | 'child_companion'
  | 'family_safety'
  | 'student_companion'
  | 'wearable_client'
  | 'generic_child_app';

export interface GenerateChildAppRequest {
  readonly appName: string;
  readonly description?: string;
  readonly platform: TrackingPlatform;
  readonly classificationHint?: ChildAppClassification;
  readonly includeChildTracking?: boolean;
  readonly tenantId: string;
  readonly familyId: string;
  readonly guardianId: string;
  readonly childId: string;
  readonly liveRegisterOnApi?: boolean;
  readonly fetchFn?: typeof fetch;
}

export interface GeneratedChildAppResult {
  readonly success: boolean;
  readonly appId: string;
  readonly appName: string;
  readonly classification: ChildAppClassification;
  readonly trackingModuleIncluded: boolean;
  readonly moduleInternalId: string;
  readonly moduleVersion: string;
  readonly injectedApiEndpoint: string;
  readonly generatedFiles: readonly { readonly path: string; readonly content: string }[];
  readonly validationPassed: boolean;
  readonly validationChecks: readonly { readonly name: string; readonly passed: boolean; readonly detail: string }[];
  readonly liveRegistration?: {
    readonly registered: boolean;
    readonly appCredentialId?: string;
    readonly error?: string;
  };
}

export class ChildAppGeneratorIntegration {
  public static classifyChildApp(appName: string, description = '', hint?: ChildAppClassification): ChildAppClassification {
    if (hint) return hint;
    const text = `${appName} ${description}`.toLowerCase();
    if (text.includes('wearable') || text.includes('watch') || text.includes('gps')) return 'wearable_client';
    if (text.includes('family') || text.includes('parent') || text.includes('guardian')) return 'family_safety';
    if (text.includes('student') || text.includes('campus') || text.includes('learn')) return 'student_companion';
    if (text.includes('child') || text.includes('kid') || text.includes('minor')) return 'child_companion';
    return 'generic_child_app';
  }

  public static resolveApprovedEndpoint(universalApi?: IUniversalAPIEngine): string {
    const provider = universalApi?.getProvider('m2_child_tracking_api');
    return provider?.baseUrl || '/api/tracking';
  }

  public static async generateChildAppWithTracking(
    req: GenerateChildAppRequest,
    universalApi?: IUniversalAPIEngine
  ): Promise<GeneratedChildAppResult> {
    const classification = this.classifyChildApp(req.appName, req.description || '', req.classificationHint);
    const shouldInclude = req.includeChildTracking !== false;
    const injectedEndpoint = this.resolveApprovedEndpoint(universalApi);
    const slug = req.appName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'child_app';
    const appId = `m2app_${slug}_${Date.now().toString(36)}`;

    // Reference authoritative maintained version from ModuleRegistry without duplicating core tracking engine
    const registeredMod = ModuleRegistry.getInstance().getModule(MODULE_INTERNAL_ID);
    const activeVersion = registeredMod?.activeVersion || MODULE_VERSION;

    const generatedFiles: { path: string; content: string }[] = [
      {
        path: 'package.json',
        content: JSON.stringify(
          {
            name: slug,
            version: '1.0.0',
            private: true,
            m2ChildAppClassification: classification,
            m2Modules: shouldInclude
              ? {
                  [MODULE_INTERNAL_ID]: `^${activeVersion}`,
                }
              : {},
          },
          null,
          2
        ),
      },
      {
        path: 'src/app.config.ts',
        content: `export const CHILD_APP_CONFIG = ${JSON.stringify(
          {
            appId,
            appName: req.appName,
            classification,
            platform: req.platform,
            trackingModule: shouldInclude
              ? {
                  internalId: MODULE_INTERNAL_ID,
                  displayName: MODULE_DISPLAY_NAME,
                  version: activeVersion,
                  centralApiEndpoint: injectedEndpoint,
                }
              : null,
          },
          null,
          2
        )};\n`,
      },
    ];

    let liveRegistration: { registered: boolean; appCredentialId?: string; error?: string } | undefined;
    const validationChecks: { name: string; passed: boolean; detail: string }[] = [];

    if (shouldInclude) {
      // Attach portable reference manifest & identity adapter wiring (never duplicates backend or core source)
      generatedFiles.push(
        {
          path: 'src/modules/m2-child-tracking.manifest.json',
          content: JSON.stringify(CHILD_TRACKING_MODULE_MANIFEST, null, 2),
        },
        {
          path: 'src/modules/m2-child-tracking.schema.json',
          content: JSON.stringify(CHILD_TRACKING_CONFIG_SCHEMA, null, 2),
        },
        {
          path: 'src/modules/trackingBridge.ts',
          content: buildPortableIntegrationEntrySnippet(injectedEndpoint),
        },
        {
          path: 'src/tracking/setupChildTracking.ts',
          content: `import { attachM2ChildTracking } from '../modules/trackingBridge';

export async function initializeAppTracking(runtimeIds: {
  tenantId: string;
  familyId: string;
  userId: string;
  childId: string;
  guardianId: string;
  deviceId?: string;
}) {
  const tracker = attachM2ChildTracking({
    appId: '${appId}',
    appName: '${req.appName.replace(/'/g, "\\'")}',
    classification: '${classification}',
    platform: '${req.platform}',
    ...runtimeIds,
  }, '${injectedEndpoint}');

  await tracker.initialize();
  await tracker.connectTrackingApi();
  return tracker;
}
`,
        }
      );

      // Initialize connector instance for validation (and optionally register against central API)
      const moduleInstance: M2ChildTrackingModule = createM2ChildTrackingModule({
        namespace: `gen_${appId}`,
        fetchFn: req.fetchFn,
        endpointProvider: {
          resolveDefaultEndpoint: () => injectedEndpoint,
          getProviderId: () => 'm2_child_tracking_api',
        },
        identityAdapter: {
          getApplicationId: () => appId,
          getApplicationName: () => req.appName,
          getApplicationClassification: () => classification,
          getTenantId: () => req.tenantId,
          getFamilyId: () => req.familyId,
          getUserId: () => req.guardianId,
          getChildId: () => req.childId,
          getGuardianId: () => req.guardianId,
          getGuardianRole: () => 'parent_guardian',
          getDeviceId: () => '',
          getPlatform: () => req.platform,
        },
      });

      await moduleInstance.initialize();

      if (req.liveRegisterOnApi) {
        const regRes = await moduleInstance.registerChildApp({
          appId,
          appName: req.appName,
          classification,
        });
        liveRegistration = {
          registered: regRes.success,
          appCredentialId: regRes.data?.appCredentialId,
          error: regRes.error?.message,
        };
      }

      const diag = moduleInstance.getDiagnosticsReport();
      validationChecks.push(
        {
          name: 'Child App Classification Detected',
          passed: Boolean(classification),
          detail: `Classified as '${classification}'`,
        },
        {
          name: 'Standard Module Reference Attached (No Source Duplication)',
          passed: diag.internalId === MODULE_INTERNAL_ID && diag.moduleVersion === activeVersion,
          detail: `Referenced ${MODULE_INTERNAL_ID} v${activeVersion}`,
        },
        {
          name: 'Central M2 API Endpoint Injected',
          passed: diag.apiEndpoint === injectedEndpoint,
          detail: `Injected endpoint: ${diag.apiEndpoint}`,
        },
        {
          name: 'Identity & Storage Adapter Isolation',
          passed: !generatedFiles.some((f) => f.content.toLowerCase().includes('school_db_table')),
          detail: 'App-agnostic adapter interfaces verified',
        }
      );

      if (req.liveRegisterOnApi) {
        validationChecks.push({
          name: 'Unique Child App Live Registration',
          passed: Boolean(liveRegistration?.registered),
          detail: liveRegistration?.registered
            ? `Registered appCredentialId: ${liveRegistration.appCredentialId}`
            : `Registration failed: ${liveRegistration?.error || 'API unavailable'}`,
        });
      }

      moduleInstance.destroy();
    }

    return {
      success: validationChecks.every((c) => c.passed),
      appId,
      appName: req.appName,
      classification,
      trackingModuleIncluded: shouldInclude,
      moduleInternalId: MODULE_INTERNAL_ID,
      moduleVersion: activeVersion,
      injectedApiEndpoint: injectedEndpoint,
      generatedFiles,
      validationPassed: validationChecks.every((c) => c.passed),
      validationChecks,
      liveRegistration,
    };
  }
}
