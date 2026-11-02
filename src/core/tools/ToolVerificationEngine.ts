/**
 * M2 Intelligence AI - Layer 06: Tool Verification Engine
 * Implements strict post-execution verification:
 * "Never claim a tool action succeeded until verification confirms it."
 */

import type {
  IToolAdapter,
  ToolAdapterOutput,
  ToolVerificationResult,
} from '../contracts/tools.js';

export class ToolVerificationEngine {
  /**
   * Verifies that the tool adapter output satisfies both universal post-conditions
   * and tool-specific invariant checks.
   */
  public async verifyResult(
    adapter: IToolAdapter,
    args: Record<string, unknown>,
    output: ToolAdapterOutput
  ): Promise<ToolVerificationResult> {
    const checkDetails: string[] = [];
    const startTime = Date.now();

    // 1. Universal Check: Success Flag
    if (!output.success) {
      return {
        verified: false,
        status: 'FAILED_VERIFICATION',
        confidence: 0,
        checkDetails: ['Output marked as unsuccessful by tool adapter.'],
        verifiedAt: startTime,
      };
    }
    checkDetails.push('UniversalCheck: Adapter reported execution success.');

    // 2. Universal Check: Output Data Payload Presence
    if (output.data === undefined || output.data === null) {
      return {
        verified: false,
        status: 'FAILED_VERIFICATION',
        confidence: 0.1,
        checkDetails: ['UniversalCheck: Output payload is null or undefined.'],
        verifiedAt: startTime,
      };
    }
    checkDetails.push('UniversalCheck: Output payload confirmed present.');

    // 3. Tool-Specific Invariant Delegated Verification
    try {
      const adapterVerification = await adapter.verify(output, args);
      checkDetails.push(...adapterVerification.checkDetails);

      if (!adapterVerification.verified) {
        return {
          verified: false,
          status: 'FAILED_VERIFICATION',
          confidence: adapterVerification.confidence,
          checkDetails,
          verifiedAt: Date.now(),
        };
      }

      return {
        verified: true,
        status: 'VERIFIED',
        confidence: Math.max(0.85, adapterVerification.confidence),
        checkDetails,
        verifiedAt: Date.now(),
      };
    } catch (err) {
      checkDetails.push(
        `VerificationException: ${err instanceof Error ? err.message : String(err)}`
      );
      return {
        verified: false,
        status: 'FAILED_VERIFICATION',
        confidence: 0,
        checkDetails,
        verifiedAt: Date.now(),
      };
    }
  }
}
