/**
 * Strict HTTPS / TLS Endpoint & Configuration JSON Validator for M2-UCTC v1.0.0
 *
 * Option A (HTTPS Endpoint URL):
 * - Rejects malformed URLs, empty strings, and insecure remote HTTP/FTP/WS endpoints.
 * - Explicitly detects JSON payloads pasted into URL fields and rejects them cleanly.
 * - Flags development/preview URLs (localhost, 127.0.0.1, ais-dev-, ais-pre-, .local)
 *   so they are never assumed to be permanent production endpoints.
 * - Accepts valid HTTPS URLs (https://...).
 * - Accepts same-origin /api/... paths when running on HTTPS or local dev loopback.
 *
 * Option B (Official M2 API Configuration JSON):
 * - Parses and validates official M2 Master Father API JSON objects.
 * - Validates canonical contract compatibility (4.0.0-M2FT or compatible v1).
 * - Rejects permanent admin/master secrets if accidentally embedded in JSON.
 */

import {
  CANONICAL_API_CONTRACT,
  type ChildAppEnvironment,
  type ConfigImportResult,
  type EndpointValidationResult,
  type ImportedM2Configuration,
} from './contracts.js';

function isLoopbackHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
}

export function isDevelopmentPreviewHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    isLoopbackHost(h) ||
    h.startsWith('ais-dev-') ||
    h.startsWith('ais-pre-') ||
    h.endsWith('.local') ||
    h.includes('.ngrok') ||
    h.includes('.trycloudflare.com')
  );
}

export function looksLikeJsonInput(raw: string): boolean {
  const trimmed = (raw || '').trim();
  return trimmed.startsWith('{') || trimmed.startsWith('[');
}

export function validateMasterEndpoint(
  rawEndpoint: string,
  options: { allowLocalLoopback?: boolean } = {}
): EndpointValidationResult {
  const trimmed = (rawEndpoint || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return {
      valid: false,
      normalizedEndpoint: '',
      isHttps: false,
      isLocalLoopback: false,
      isDevelopmentPreview: false,
      isJsonPayload: false,
      reason: 'M2 Master Tracking API Endpoint is required.',
    };
  }

  // Strictly prevent pasting JSON configuration objects into the Option A URL field
  if (looksLikeJsonInput(trimmed)) {
    return {
      valid: false,
      normalizedEndpoint: '',
      isHttps: false,
      isLocalLoopback: false,
      isDevelopmentPreview: false,
      isJsonPayload: true,
      reason:
        'JSON configuration objects must not be pasted into the URL field. Switch to Option B (Import API Config JSON).',
    };
  }

  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      normalizedEndpoint: '',
      isHttps: false,
      isLocalLoopback: false,
      isDevelopmentPreview: false,
      isJsonPayload: false,
      reason: 'Endpoint URL must not contain whitespace.',
    };
  }

  // Allow relative same-origin API paths (e.g. /api/tracking) when hosted on HTTPS or local dev
  if (trimmed.startsWith('/')) {
    if (!trimmed.startsWith('/api/')) {
      return {
        valid: false,
        normalizedEndpoint: '',
        isHttps: false,
        isLocalLoopback: false,
        isDevelopmentPreview: false,
        isJsonPayload: false,
        reason: 'Relative endpoint path must point to an approved /api/ route (e.g., /api/tracking).',
      };
    }

    const browserHost = typeof window !== 'undefined' ? window.location?.hostname || '' : '';
    const browserHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const browserLoopback = typeof window !== 'undefined' && isLoopbackHost(browserHost);
    const isPreview = browserHost ? isDevelopmentPreviewHost(browserHost) : Boolean(options.allowLocalLoopback);

    if (!browserHttps && !browserLoopback && !options.allowLocalLoopback) {
      return {
        valid: false,
        normalizedEndpoint: '',
        isHttps: false,
        isLocalLoopback: false,
        isDevelopmentPreview: isPreview,
        isJsonPayload: false,
        reason: 'HTTPS origin required for relative M2 Master API endpoints.',
      };
    }

    return {
      valid: true,
      normalizedEndpoint: trimmed,
      isHttps: browserHttps,
      isLocalLoopback: browserLoopback || Boolean(options.allowLocalLoopback),
      isDevelopmentPreview: isPreview,
      isJsonPayload: false,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedEndpoint: '',
      isHttps: false,
      isLocalLoopback: false,
      isDevelopmentPreview: false,
      isJsonPayload: false,
      reason: 'Invalid URL format. Provide an official HTTPS URL (https://...) to your M2 Master Father Tracking API.',
    };
  }

  const isPreview = isDevelopmentPreviewHost(parsed.hostname);

  if (parsed.protocol === 'https:') {
    return {
      valid: true,
      normalizedEndpoint: trimmed,
      isHttps: true,
      isLocalLoopback: isLoopbackHost(parsed.hostname),
      isDevelopmentPreview: isPreview,
      isJsonPayload: false,
    };
  }

  if (parsed.protocol === 'http:' && isLoopbackHost(parsed.hostname)) {
    const browserLoopback =
      typeof window !== 'undefined' && isLoopbackHost(window.location?.hostname || '');
    if (options.allowLocalLoopback || browserLoopback) {
      return {
        valid: true,
        normalizedEndpoint: trimmed,
        isHttps: false,
        isLocalLoopback: true,
        isDevelopmentPreview: true,
        isJsonPayload: false,
      };
    }
  }

  return {
    valid: false,
    normalizedEndpoint: '',
    isHttps: false,
    isLocalLoopback: false,
    isDevelopmentPreview: isPreview,
    isJsonPayload: false,
    reason: 'HTTPS/TLS is required. Unencrypted HTTP or non-HTTPS endpoints are rejected.',
  };
}

export function isCompatibleFatherContract(version?: string): boolean {
  if (!version) return false;
  const v = version.trim();
  return v === CANONICAL_API_CONTRACT || v === '4.0.0-M2FT' || v === 'v1' || v.startsWith('4.');
}

/**
 * Option B: Parses and validates an official M2 API configuration JSON payload.
 * Never accepts raw URL strings (use Option A for URLs) and never embeds permanent secrets.
 */
export function parseAndValidateM2ConfigJson(
  rawInput: string | Record<string, unknown>,
  options: { allowLocalLoopback?: boolean } = {}
): ConfigImportResult {
  const errors: string[] = [];
  let obj: Record<string, unknown>;

  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { valid: false, errors: ['M2 API configuration JSON cannot be empty.'] };
    }
    if (!looksLikeJsonInput(trimmed)) {
      return {
        valid: false,
        errors: [
          'Input is not a JSON object. If you have an endpoint URL, use Option A (Paste HTTPS Endpoint URL).',
        ],
      };
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { valid: false, errors: ['M2 API configuration must be a JSON object.'] };
      }
      obj = parsed as Record<string, unknown>;
    } catch (err) {
      return {
        valid: false,
        errors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`],
      };
    }
  } else if (rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)) {
    obj = rawInput;
  } else {
    return { valid: false, errors: ['M2 API configuration must be a valid JSON object.'] };
  }

  // Reject permanent master/admin secrets in imported configuration JSON
  const forbiddenSecretKeys = ['adminSecret', 'masterSecret', 'signingSecret', 'privateKey', 'hmacSecret'];
  for (const key of forbiddenSecretKeys) {
    if (key in obj && obj[key]) {
      errors.push(`Security rejection: configuration JSON must not contain permanent secret '${key}'.`);
    }
  }

  const rawEndpoint = String(
    obj.apiEndpoint ?? obj.fatherApiEndpoint ?? obj.fatherApiUrl ?? obj.endpoint ?? obj.baseUrl ?? ''
  ).trim();

  const endpointValidation = validateMasterEndpoint(rawEndpoint, options);
  if (!endpointValidation.valid) {
    errors.push(endpointValidation.reason || 'Configuration JSON contains an invalid apiEndpoint.');
  }

  const rawContract = String(
    obj.contractVersion ?? obj.canonicalContract ?? obj.apiContract ?? obj.apiVersion ?? ''
  ).trim();
  if (!rawContract) {
    errors.push(`Missing 'contractVersion'. Expected '${CANONICAL_API_CONTRACT}'.`);
  } else if (!isCompatibleFatherContract(rawContract)) {
    errors.push(
      `Incompatible Father API contract '${rawContract}'. This connector requires '${CANONICAL_API_CONTRACT}'.`
    );
  }

  if (errors.length > 0) {
    return { valid: false, endpointValidation, errors };
  }

  const envVal = typeof obj.environment === 'string' ? obj.environment.trim().toLowerCase() : undefined;
  const environment: ChildAppEnvironment | undefined =
    envVal === 'production' || envVal === 'preview' || envVal === 'development' ? envVal : undefined;

  const config: ImportedM2Configuration = {
    apiEndpoint: endpointValidation.normalizedEndpoint,
    contractVersion: rawContract,
    serviceName: typeof obj.serviceName === 'string' ? obj.serviceName.trim() : undefined,
    apiIdentifier: typeof obj.apiIdentifier === 'string' ? obj.apiIdentifier.trim() : undefined,
    environment,
    tenantId: typeof obj.tenantId === 'string' ? obj.tenantId.trim() : undefined,
    familyId: typeof obj.familyId === 'string' ? obj.familyId.trim() : undefined,
    childId: typeof obj.childId === 'string' ? obj.childId.trim() : undefined,
    guardianId: typeof obj.guardianId === 'string' ? obj.guardianId.trim() : undefined,
    importedAt: Date.now(),
  };

  return {
    valid: true,
    config,
    endpointValidation,
    errors: [],
  };
}
