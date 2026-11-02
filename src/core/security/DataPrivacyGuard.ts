/**
 * M2 Intelligence AI - Phase 19: Data Privacy & Transmission Guard
 * Enforces data tier classification (user_private, system_core, model_generated, external_untrusted),
 * PII minimization, and strict authorization barriers before outbound external data transmission.
 */

import type { DataClassification, DataPrivacyAssessment } from '../contracts/security.js';

export class DataPrivacyGuard {
  // PII detection regex patterns
  private readonly piiPatterns: Array<{ type: string; regex: RegExp }> = [
    { type: 'Credit Card Number', regex: /\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|6(?:011|5[0-9]{2})[0-9]{12})\b/g },
    { type: 'US Social Security Number', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
    { type: 'Direct Email Address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
    { type: 'North American Phone Number', regex: /\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/g },
  ];

  /**
   * Assesses content for PII and checks if external transmission requires explicit authorization.
   */
  public assessPrivacy(
    content: string,
    declaredClassification: DataClassification = 'user_private'
  ): DataPrivacyAssessment {
    const piiTypesFound: string[] = [];
    let minimized = content;

    for (const { type, regex } of this.piiPatterns) {
      if (regex.test(content)) {
        piiTypesFound.push(type);
        // Minimize/mask PII in the minimized representation
        minimized = minimized.replace(regex, (match) => {
          if (type === 'Credit Card Number') {
            return `[REDACTED_CARD:****${match.slice(-4)}]`;
          }
          if (type === 'US Social Security Number') {
            return '[REDACTED_SSN:***-**-****]';
          }
          if (type === 'North American Phone Number') {
            return '[REDACTED_PHONE:***-***-****]';
          }
          return `[REDACTED_${type.toUpperCase().replace(/\s+/g, '_')}]`;
        });
      }
    }

    const containsPii = piiTypesFound.length > 0;

    // External transmission rule:
    // 'user_private' or any content containing sensitive PII CANNOT be sent externally without user authorization.
    const authorizationRequired = declaredClassification === 'user_private' || containsPii;
    const externalTransmissionPermitted = !authorizationRequired;

    return {
      classification: declaredClassification,
      containsPii,
      piiTypesFound,
      minimizedContent: minimized,
      externalTransmissionPermitted,
      authorizationRequired,
    };
  }

  /**
   * Verifies if a data payload is allowed to be transmitted to an external service or API.
   */
  public verifyExternalTransmission(
    payload: string,
    targetEndpoint: string,
    userHasExplicitlyAuthorized: boolean
  ): { permitted: boolean; reason: string } {
    const assessment = this.assessPrivacy(payload);

    if (assessment.authorizationRequired && !userHasExplicitlyAuthorized) {
      return {
        permitted: false,
        reason: `External transmission to '${targetEndpoint}' blocked: payload contains private data or PII (${assessment.piiTypesFound.join(', ') || 'user_private'}) without explicit user consent.`,
      };
    }

    return {
      permitted: true,
      reason: `Outbound transmission to '${targetEndpoint}' authorized. Data minimization applied.`,
    };
  }
}
