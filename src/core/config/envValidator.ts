/**
 * M2 Secrets & Environment Schema Validator (Server-Safe)
 * Checks required/optional environment keys without ever logging secret values.
 */

export interface EnvVarSpec {
  key: string;
  required: boolean;
  secret: boolean;
  description: string;
  minLength?: number;
}

export const M2_ENV_SCHEMA: readonly EnvVarSpec[] = [
  {
    key: 'GEMINI_API_KEY',
    required: true,
    secret: true,
    description: 'Server-side AI inference key (managed via Vault, GitHub Secrets, or platform Secrets).',
    minLength: 10,
  },
  {
    key: 'APP_URL',
    required: false,
    secret: false,
    description: 'Public base URL for callbacks and CORS validation.',
  },
  {
    key: 'M2_SESSION_SECRET',
    required: false,
    secret: true,
    description: 'HMAC signing secret for session tokens (rotate quarterly).',
    minLength: 24,
  },
  {
    key: 'M2_EXTERNAL_LLM_API_KEY',
    required: false,
    secret: true,
    description: 'Optional external hybrid AI provider API key (server-side only).',
  },
  {
    key: 'SEARXNG_URL',
    required: false,
    secret: false,
    description: 'Optional self-hosted metasearch instance URL.',
  },
];

export interface EnvValidationReport {
  valid: boolean;
  missingRequired: string[];
  weakSecrets: string[];
  configuredKeys: string[];
}

export function validateEnvironmentMap(env: Record<string, string | undefined>): EnvValidationReport {
  const missingRequired: string[] = [];
  const weakSecrets: string[] = [];
  const configuredKeys: string[] = [];

  for (const spec of M2_ENV_SCHEMA) {
    const raw = (env[spec.key] ?? '').trim();
    const isPlaceholder = /^MY_.*_KEY$/i.test(raw) || /^MY_APP_URL$/i.test(raw);
    const hasValue = raw.length > 0 && !isPlaceholder;

    if (hasValue) {
      configuredKeys.push(spec.key);
      if (spec.secret && spec.minLength && raw.length < spec.minLength) {
        weakSecrets.push(spec.key);
      }
    } else if (spec.required) {
      missingRequired.push(spec.key);
    }
  }

  return {
    valid: missingRequired.length === 0 && weakSecrets.length === 0,
    missingRequired,
    weakSecrets,
    configuredKeys,
  };
}

export function maskSecretStatus(value: string | undefined): 'configured' | 'unset' {
  if (!value || !value.trim() || /^MY_.*_KEY$/i.test(value.trim())) return 'unset';
  return 'configured';
}
