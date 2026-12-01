/**
 * M2 Universal Knowledge Academy & Provenance Schema
 * Covers: Language Academy, Technical & Engineering Knowledge (8 Domains),
 * and Global Constitution & Law Library with strict provenance and versioning.
 */

export type VerificationStatus =
  | 'VERIFIED_STANDARD'
  | 'COMMUNITY_REVIEWED'
  | 'UNOFFICIAL_REFERENCE'
  | 'METADATA_ONLY';

export type LawVersionStatus =
  | 'OFFICIAL TEXT'
  | 'UNOFFICIAL TRANSLATION'
  | 'HISTORICAL VERSION'
  | 'PROPOSED AMENDMENT'
  | 'CURRENTLY VERIFIED VERSION';

export interface KnowledgeProvenance {
  source: string;
  authorOrPublisher: string;
  date: string;
  language: string;
  license: string;
  verificationStatus: VerificationStatus;
  version: string;
  originalReference: string;
}

export type AcademyDomain = 'language' | 'technical' | 'law' | 'office' | 'health' | 'software';

export interface SafeKnowledgeUpdateProposal {
  id: string;
  domain: AcademyDomain;
  targetId: string;
  title: string;
  summary: string;
  proposedPatch: Record<string, unknown>;
  previousSnapshot: Record<string, unknown>;
  provenance: KnowledgeProvenance;
  status: 'PENDING_REVIEW' | 'APPLIED' | 'ROLLED_BACK' | 'REJECTED';
  proposedBy: string;
  proposedAt: number;
  appliedAt?: number;
  appliedBy?: string;
  rolledBackAt?: number;
  rolledBackBy?: string;
  checksumSha256: string;
}

export interface AcademySearchHit {
  domain: AcademyDomain;
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  provenance: KnowledgeProvenance;
  relevanceScore: number;
}
