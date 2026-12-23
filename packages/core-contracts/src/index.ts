/**
 * @m2/core-contracts — Shared Core Business Logic & Type Contracts
 *
 * Single source of truth shared across all M2 Master Software applications:
 * - M2 AI Master (Father App)
 * - M2 Intelligence AI
 * - M2 Wallet (VTU, Airtime, Data, Utilities)
 * - M2 School (Education & Administration)
 * - M2 Hotel (Bookings & Hospitality)
 * - M2 LedgerBook (Business Accounting & Ledgers)
 *
 * Changes here propagate safely across all consuming apps via TypeScript
 * Project References (tsconfig.monorepo.json).
 */

export type M2AppId =
  | 'm2-ai-master'
  | 'm2-intelligence-ai'
  | 'm2-wallet'
  | 'm2-school'
  | 'm2-hotel'
  | 'm2-ledgerbook';

export type M2UserRole = 'owner' | 'admin' | 'staff' | 'member' | 'guest';

export interface M2AppDescriptor {
  id: M2AppId;
  name: string;
  domain: string;
  requiresAuth: boolean;
  minCoreVersion: string;
}

export const M2_ECOSYSTEM_APPS: Readonly<Record<M2AppId, M2AppDescriptor>> = {
  'm2-ai-master': {
    id: 'm2-ai-master',
    name: 'M2 AI Master',
    domain: 'Central Orchestration & Governance',
    requiresAuth: true,
    minCoreVersion: '1.0.0',
  },
  'm2-intelligence-ai': {
    id: 'm2-intelligence-ai',
    name: 'M2 Intelligence AI',
    domain: 'AI Research & Engineering Assistant',
    requiresAuth: true,
    minCoreVersion: '1.0.0',
  },
  'm2-wallet': {
    id: 'm2-wallet',
    name: 'M2 Wallet',
    domain: 'VTU, Airtime, Data & Utility Bills',
    requiresAuth: true,
    minCoreVersion: '1.0.0',
  },
  'm2-school': {
    id: 'm2-school',
    name: 'M2 School',
    domain: 'School Administration & Learning',
    requiresAuth: true,
    minCoreVersion: '1.0.0',
  },
  'm2-hotel': {
    id: 'm2-hotel',
    name: 'M2 Hotel',
    domain: 'Hospitality & Bookings Operations',
    requiresAuth: true,
    minCoreVersion: '1.0.0',
  },
  'm2-ledgerbook': {
    id: 'm2-ledgerbook',
    name: 'M2 LedgerBook',
    domain: 'Accounting & Business Transactions',
    requiresAuth: true,
    minCoreVersion: '1.0.0',
  },
};

/* ============================================================================
 * Shared Auth Service Contracts
 * ============================================================================ */

export interface M2AuthIdentity {
  userId: string;
  email: string;
  displayName: string;
  role: M2UserRole;
  appScope: M2AppId;
  sessionIssuedAt: number;
  sessionExpiresAt: number;
}

export interface M2AuthCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface M2AuthSessionResult {
  authenticated: boolean;
  identity?: M2AuthIdentity;
  errorCode?: 'INVALID_CREDENTIALS' | 'SESSION_EXPIRED' | 'RATE_LIMITED' | 'ACCOUNT_DISABLED';
  message?: string;
}

/* ============================================================================
 * Shared API Envelope & Error Contracts
 * ============================================================================ */

export interface M2ApiSuccess<T> {
  success: true;
  data: T;
  requestId?: string;
  timestamp: number;
}

export interface M2ApiError {
  success: false;
  code: string;
  error: string;
  retryable: boolean;
  requestId?: string;
  timestamp: number;
}

export type M2ApiResponse<T> = M2ApiSuccess<T> | M2ApiError;

export function createApiSuccess<T>(data: T, requestId?: string): M2ApiSuccess<T> {
  return {
    success: true,
    data,
    ...(requestId ? { requestId } : {}),
    timestamp: Date.now(),
  };
}

export function createApiError(
  code: string,
  error: string,
  retryable = false,
  requestId?: string
): M2ApiError {
  return {
    success: false,
    code,
    error,
    retryable,
    ...(requestId ? { requestId } : {}),
    timestamp: Date.now(),
  };
}

/* ============================================================================
 * Shared Validation Schemas & Runtime Guards
 * ============================================================================ */

export interface M2ValidationResult<T> {
  valid: boolean;
  value?: T;
  errors: string[];
}

const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{3,128}$/;

export function validateEmail(raw: unknown): M2ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { valid: false, errors: ['Email must be a string.'] };
  }
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
    return { valid: false, errors: ['Enter a valid email address.'] };
  }
  return { valid: true, value: normalized, errors: [] };
}

export function validateSemVer(raw: unknown): M2ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { valid: false, errors: ['Version must be a string.'] };
  }
  const trimmed = raw.trim();
  if (!SEMVER_PATTERN.test(trimmed)) {
    return { valid: false, errors: ['Version must follow X.Y.Z semantic format.'] };
  }
  return { valid: true, value: trimmed, errors: [] };
}

export function validateSafeId(raw: unknown, label = 'ID'): M2ValidationResult<string> {
  if (typeof raw !== 'string' || !SAFE_ID_PATTERN.test(raw.trim())) {
    return { valid: false, errors: [`${label} must be 3-128 alphanumeric, dash, or underscore characters.`] };
  }
  return { valid: true, value: raw.trim(), errors: [] };
}

export function validateAuthCredentials(input: unknown): M2ValidationResult<M2AuthCredentials> {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Credentials payload is required.'] };
  }
  const candidate = input as Record<string, unknown>;
  const emailCheck = validateEmail(candidate.email);
  if (!emailCheck.valid) errors.push(...emailCheck.errors);

  const password = typeof candidate.password === 'string' ? candidate.password : '';
  if (password.length < 6) {
    errors.push('Password must be at least 6 characters.');
  }

  if (errors.length > 0 || !emailCheck.value) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    value: {
      email: emailCheck.value,
      password,
      rememberMe: Boolean(candidate.rememberMe),
    },
    errors: [],
  };
}

export interface M2TelemetryEvent {
  id: string;
  appId: M2AppId;
  severity: 'info' | 'warning' | 'error';
  category: 'runtime_error' | 'performance' | 'network' | 'memory' | 'user_action';
  message: string;
  durationMs?: number;
  metadata?: Record<string, string | number | boolean>;
  timestamp: number;
}
