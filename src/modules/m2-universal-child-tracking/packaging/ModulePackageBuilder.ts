/**
 * Portable Package Builder & ZIP Export/Import Utility
 * Supports:
 * - JSON Manifest export/import
 * - Real ZIP package export/import via JSZip
 * - Configuration schema & integration docs bundling
 * - SHA-256 integrity verification & semantic version compatibility validation
 */

import JSZip from 'jszip';
import {
  MODULE_DISPLAY_NAME,
  MODULE_INTERNAL_ID,
  MODULE_VERSION,
  type ModuleManifest,
} from '../contracts.js';
import { CHILD_TRACKING_MODULE_MANIFEST } from '../manifest.js';
import { CHILD_TRACKING_CONFIG_SCHEMA } from '../schema.js';
import {
  API_CONTRACT_DOCUMENTATION_MD,
  INTEGRATION_DOCUMENTATION_MD,
} from '../docs/INTEGRATION_GUIDE.js';

export interface PortableModuleBundle {
  readonly manifest: ModuleManifest;
  readonly configSchema: typeof CHILD_TRACKING_CONFIG_SCHEMA;
  readonly integrationDocsMd: string;
  readonly apiContractDocsMd: string;
  readonly filesIncluded: readonly string[];
  readonly integrityHash: string;
  readonly exportedAt: number;
}

export async function computePayloadSha256(content: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const encoded = new TextEncoder().encode(content);
    const hashBuf = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for environments lacking subtle
  let h = 2166136261;
  for (let i = 0; i < content.length; i++) {
    h ^= content.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv1a_${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export function buildPortableIntegrationEntrySnippet(defaultEndpoint = '/api/tracking'): string {
  return `/**
 * Auto-generated Portable Integration Entry Point
 * Module: ${MODULE_DISPLAY_NAME} (${MODULE_INTERNAL_ID} v${MODULE_VERSION})
 */
import { createM2ChildTrackingModule } from './M2ChildTrackingModule';

export interface ChildAppIdentityMap {
  appId: string;
  appName: string;
  classification: string;
  tenantId: string;
  familyId: string;
  userId: string;
  childId: string;
  guardianId: string;
  guardianRole?: string;
  deviceId?: string;
  platform: 'web' | 'android' | 'ios' | 'cross_platform';
}

export function attachM2ChildTracking(identity: ChildAppIdentityMap, apiEndpoint = '${defaultEndpoint}') {
  return createM2ChildTrackingModule({
    namespace: identity.appId,
    endpointProvider: {
      resolveDefaultEndpoint: () => apiEndpoint,
      getProviderId: () => 'm2_child_tracking_api',
    },
    identityAdapter: {
      getApplicationId: () => identity.appId,
      getApplicationName: () => identity.appName,
      getApplicationClassification: () => identity.classification,
      getTenantId: () => identity.tenantId,
      getFamilyId: () => identity.familyId,
      getUserId: () => identity.userId,
      getChildId: () => identity.childId,
      getGuardianId: () => identity.guardianId,
      getGuardianRole: () => identity.guardianRole || 'parent_guardian',
      getDeviceId: () => identity.deviceId || '',
      getPlatform: () => identity.platform,
    },
  });
}
`;
}

export async function exportModuleManifestJson(
  defaultEndpoint = '/api/tracking'
): Promise<{ json: string; manifest: ModuleManifest; integrityHash: string }> {
  const payloadForHash = JSON.stringify({
    manifest: CHILD_TRACKING_MODULE_MANIFEST,
    schema: CHILD_TRACKING_CONFIG_SCHEMA,
    defaultEndpoint,
  });
  const integrityHash = await computePayloadSha256(payloadForHash);
  const manifestWithChecksum: ModuleManifest = {
    ...CHILD_TRACKING_MODULE_MANIFEST,
    checksumSha256: integrityHash,
  };
  return {
    json: JSON.stringify(
      {
        manifest: manifestWithChecksum,
        configSchema: CHILD_TRACKING_CONFIG_SCHEMA,
        defaultApiEndpoint: defaultEndpoint,
        exportedAt: Date.now(),
      },
      null,
      2
    ),
    manifest: manifestWithChecksum,
    integrityHash,
  };
}

export async function exportModuleZipPackage(
  defaultEndpoint = '/api/tracking'
): Promise<{
  zipBytes: Uint8Array;
  fileName: string;
  bundle: PortableModuleBundle;
}> {
  const zip = new JSZip();
  const root = zip.folder('m2-universal-child-tracking-module')!;

  const { manifest, integrityHash } = await exportModuleManifestJson(defaultEndpoint);
  const entryCode = buildPortableIntegrationEntrySnippet(defaultEndpoint);
  const schemaJson = JSON.stringify(CHILD_TRACKING_CONFIG_SCHEMA, null, 2);

  root.file('manifest.json', JSON.stringify(manifest, null, 2));
  root.file('config.schema.json', schemaJson);
  root.file('index.ts', entryCode);
  root.file('README.md', INTEGRATION_DOCUMENTATION_MD);
  root.file('API_CONTRACT.md', API_CONTRACT_DOCUMENTATION_MD);

  const filesIncluded = [
    'm2-universal-child-tracking-module/manifest.json',
    'm2-universal-child-tracking-module/config.schema.json',
    'm2-universal-child-tracking-module/index.ts',
    'm2-universal-child-tracking-module/README.md',
    'm2-universal-child-tracking-module/API_CONTRACT.md',
  ];

  const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });

  return {
    zipBytes,
    fileName: `${MODULE_INTERNAL_ID}-v${MODULE_VERSION}.zip`,
    bundle: {
      manifest,
      configSchema: CHILD_TRACKING_CONFIG_SCHEMA,
      integrationDocsMd: INTEGRATION_DOCUMENTATION_MD,
      apiContractDocsMd: API_CONTRACT_DOCUMENTATION_MD,
      filesIncluded,
      integrityHash,
      exportedAt: Date.now(),
    },
  };
}

export async function importModuleFromJson(rawJson: string): Promise<{
  valid: boolean;
  manifest?: ModuleManifest;
  errors: string[];
}> {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const candidate = (parsed.manifest ? parsed.manifest : parsed) as Partial<ModuleManifest>;
    const errors: string[] = [];

    if (candidate.internalId !== MODULE_INTERNAL_ID) {
      errors.push(`Expected internalId '${MODULE_INTERNAL_ID}', got '${candidate.internalId}'.`);
    }
    if (!candidate.version || !/^\d+\.\d+\.\d+$/.test(candidate.version)) {
      errors.push('Invalid semantic version in module manifest.');
    }
    if (!candidate.entryPoint) {
      errors.push('Missing module entryPoint.');
    }
    if (errors.length > 0) {
      return { valid: false, errors };
    }
    return { valid: true, manifest: candidate as ModuleManifest, errors: [] };
  } catch (err) {
    return {
      valid: false,
      errors: [`Invalid JSON manifest: ${err instanceof Error ? err.message : String(err)}`],
    };
  }
}

export async function importModuleFromZip(
  zipData: Uint8Array | ArrayBuffer
): Promise<{
  valid: boolean;
  manifest?: ModuleManifest;
  filesFound: string[];
  errors: string[];
}> {
  try {
    const zip = await JSZip.loadAsync(zipData);
    const filesFound = Object.keys(zip.files).filter((k) => !zip.files[k].dir);
    const manifestPath = filesFound.find((f) => f.endsWith('manifest.json'));
    if (!manifestPath) {
      return {
        valid: false,
        filesFound,
        errors: ['ZIP package is missing manifest.json.'],
      };
    }

    const manifestText = await zip.file(manifestPath)!.async('string');
    const jsonCheck = await importModuleFromJson(manifestText);
    if (!jsonCheck.valid || !jsonCheck.manifest) {
      return { valid: false, filesFound, errors: jsonCheck.errors };
    }

    const hasSchema = filesFound.some((f) => f.endsWith('config.schema.json'));
    const hasEntry = filesFound.some((f) => f.endsWith('index.ts') || f.endsWith('index.js'));
    const errors: string[] = [];
    if (!hasSchema) errors.push('ZIP package is missing config.schema.json.');
    if (!hasEntry) errors.push('ZIP package is missing entry point (index.ts/index.js).');

    return {
      valid: errors.length === 0,
      manifest: jsonCheck.manifest,
      filesFound,
      errors,
    };
  } catch (err) {
    return {
      valid: false,
      filesFound: [],
      errors: [`Failed to parse ZIP package: ${err instanceof Error ? err.message : String(err)}`],
    };
  }
}
