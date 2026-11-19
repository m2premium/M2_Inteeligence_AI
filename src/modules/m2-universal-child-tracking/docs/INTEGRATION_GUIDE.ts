/**
 * M2 Universal Child Tracking Module - Integration & API Contract Documentation
 * Bundled automatically inside exported ZIP/JSON integration packages.
 */

export const INTEGRATION_DOCUMENTATION_MD = `# M2 Universal Child Tracking Module (\`m2UniversalChildTrackingModule\`)

- **Display Name:** M2 Child Tracking
- **Version:** 1.0.0
- **Architecture:** Portable, app-agnostic, dependency-inverted module

## 1. Quick Integration Into Any M2 Child App

Implement \`IdentityAdapter\` to map your Child App's existing identity system without changing any module core code or central backend:

\`\`\`typescript
import { createM2ChildTrackingModule } from './m2-universal-child-tracking';

const tracking = createM2ChildTrackingModule({
  namespace: 'my_child_app_instance',
  identityAdapter: {
    getApplicationId: () => 'my_companion_app',
    getApplicationName: () => 'My Companion App',
    getApplicationClassification: () => 'family_safety',
    getTenantId: () => currentOrg.id,
    getFamilyId: () => currentFamily.id,
    getUserId: () => currentUser.id,
    getChildId: () => activeChild.id,
    getGuardianId: () => activeGuardian.id,
    getGuardianRole: () => 'parent_guardian',
    getDeviceId: () => deviceProfile.id,
    getPlatform: () => 'web', // 'web' | 'android' | 'ios' | 'cross_platform'
  },
});

await tracking.initialize();
await tracking.connectTrackingApi();
await tracking.registerChildApp();
await tracking.enrollDevice();
await tracking.authorizeGuardianPairing({ explicitConsent: true, consentScope: ['foreground'] });
await tracking.enableLocationSharing({ explicitUserConsent: true, notificationAcknowledged: true });
\`\`\`

## 2. Privacy, Permissions & Consent Guarantees
- Never activates location tracking silently.
- Requires explicit user notification and guardian pairing consent before transmitting coordinates.
- Enforces Android (\`ACCESS_FINE_LOCATION\`, \`ACCESS_BACKGROUND_LOCATION\`) and iOS (\`WhenInUse\`, \`Always\`) permission boundaries.
- Never embeds M2 Master administrative secrets inside Child Apps; uses short-lived Bearer access tokens + refresh token rotation.
`;

export const API_CONTRACT_DOCUMENTATION_MD = `# M2 Master Central Child Tracking API Contract (v1)

**Default Base Endpoint (Resolved via M2 Master Central API Provider):** \`/api/tracking\`

## Verified Endpoints

| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| \`GET\` | \`/api/tracking/health\` | No | Verifies API operational status and schema compatibility (\`1.0.0\`). |
| \`POST\` | \`/api/tracking/apps/register\` | No | Registers a unique Child App and returns per-app \`appCredentialId\` + \`appSecret\`. |
| \`POST\` | \`/api/tracking/devices/enroll\` | App Credential | Enrolls a device under \`(appId, tenantId, familyId, childId)\` and issues short-lived Bearer access + rotatable refresh tokens. |
| \`POST\` | \`/api/tracking/pairing/request\` | Device / Guardian | Executes consent-gated Parent/Guardian pairing (\`consentGranted: true\`), binding strict \`(tenantId, familyId, childId, guardianId)\` ownership. |
| \`POST\` | \`/api/tracking/auth/refresh\` | Refresh Token | Validates and rotates refresh token (single-use; reuse rejected) and issues fresh short-lived access token. |
| \`POST\` | \`/api/tracking/auth/revoke\` | Bearer / IDs | Revokes active access token (\`jti\`), refresh tokens, device enrollment, or pairing authorization. |
| \`POST\` | \`/api/tracking/locations\` | Bearer Token | Ingests authorized location fixes (online or reconnected offline batch) and applies \`retentionDays\` pruning. |
| \`GET\` | \`/api/tracking/locations/:childId\` | Bearer Token | Returns latest location and authorized history; enforces strict tenant/family/child ownership (\`403\` on mismatch). |
| \`DELETE\` | \`/api/tracking/locations/:childId\` | Bearer Token | Deletes stored child location history under user/guardian retention control. |
| \`GET\` | \`/api/tracking/audit\` | Bearer Token | Returns redacted audit trail scoped strictly to caller's \`tenantId\` + \`familyId\`. |
`;
