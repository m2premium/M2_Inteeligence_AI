/**
 * Layer 05: Learned Concept Manager
 * Manages learned-concept ontology, entity relations, confidence, and attributes.
 */

import type {
  ILearnedConceptManager,
  LearnedConcept,
  LearnedConceptRelation,
  MemoryVerificationStatus,
} from '../contracts/memory.js';

export class LearnedConceptManager implements ILearnedConceptManager {
  private readonly concepts: Map<string, LearnedConcept> = new Map();
  private readonly nameToIdIndex: Map<string, string> = new Map();

  constructor() {
    this.seedBaselineConcepts();
  }

  private seedBaselineConcepts(): void {
    const baseline: Array<Omit<LearnedConcept, 'id' | 'createdAt' | 'updatedAt' | 'version'>> = [
      {
        name: 'Epistemic Truth Categorization',
        category: 'Epistemology & AI Safety',
        definition: 'Strict classification system that labels claims based on verifiable evidence rather than speculative hallucination.',
        attributes: {
          tiersSupported: 7,
          deterministic: true,
          requiresAttribution: true,
        },
        relatedConcepts: [
          {
            targetConceptId: 'concept_self_learning',
            targetConceptName: 'Controlled Self-Learning',
            relationType: 'depends_on',
            confidence: 0.95,
          },
        ],
        sourceReferences: ['M2 Foundation Specification Layer 04/05'],
        confidenceScore: 0.98,
        verificationStatus: 'VERIFIED',
        riskAssessment: {
          level: 'low',
          category: 'general',
          requiresPermission: false,
        },
      },
      {
        name: 'Controlled Self-Learning',
        category: 'Machine Intelligence Architecture',
        definition: 'Systematic 9-stage knowledge assimilation pipeline preventing memory poisoning without modifying core AI neural weights.',
        attributes: {
          weightsModified: false,
          safetyGateActive: true,
          stagesCount: 9,
        },
        relatedConcepts: [
          {
            targetConceptId: 'concept_epistemic_truth',
            targetConceptName: 'Epistemic Truth Categorization',
            relationType: 'corroborates',
            confidence: 0.99,
          },
        ],
        sourceReferences: ['M2 Intelligence AI Safety Guidelines'],
        confidenceScore: 0.99,
        verificationStatus: 'VERIFIED',
        riskAssessment: {
          level: 'low',
          category: 'system_critical',
          requiresPermission: false,
        },
      },
    ];

    for (const item of baseline) {
      void this.defineConcept(item);
    }
  }

  public async defineConcept(
    conceptInput: Omit<LearnedConcept, 'id' | 'createdAt' | 'updatedAt' | 'version'>
  ): Promise<LearnedConcept> {
    const existingId = this.nameToIdIndex.get(conceptInput.name.toLowerCase().trim());
    const existing = existingId ? this.concepts.get(existingId) : undefined;
    const now = Date.now();

    const id = existing ? existing.id : `concept-${now}-${Math.random().toString(36).slice(2, 8)}`;
    const version = existing ? existing.version + 1 : 1;

    const concept: LearnedConcept = {
      ...conceptInput,
      id,
      version,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      relatedConcepts: [...conceptInput.relatedConcepts],
      sourceReferences: [...conceptInput.sourceReferences],
    };

    this.concepts.set(id, concept);
    this.nameToIdIndex.set(conceptInput.name.toLowerCase().trim(), id);
    return concept;
  }

  public async getConcept(idOrName: string): Promise<LearnedConcept | undefined> {
    let concept = this.concepts.get(idOrName);
    if (!concept) {
      const idFromName = this.nameToIdIndex.get(idOrName.toLowerCase().trim());
      if (idFromName) {
        concept = this.concepts.get(idFromName);
      }
    }
    return concept;
  }

  public listConcepts(): readonly LearnedConcept[] {
    return Array.from(this.concepts.values());
  }

  public async linkConcepts(
    sourceId: string,
    targetId: string,
    relation: LearnedConceptRelation['relationType'],
    confidence: number
  ): Promise<boolean> {
    const source = this.concepts.get(sourceId);
    const target = this.concepts.get(targetId);
    if (!source || !target) {
      return false;
    }

    const existingRelIndex = source.relatedConcepts.findIndex(r => r.targetConceptId === targetId);
    const newRelation: LearnedConceptRelation = {
      targetConceptId: targetId,
      targetConceptName: target.name,
      relationType: relation,
      confidence: Math.max(0, Math.min(1, confidence)),
    };

    const updatedRelations = [...source.relatedConcepts];
    if (existingRelIndex >= 0) {
      updatedRelations[existingRelIndex] = newRelation;
    } else {
      updatedRelations.push(newRelation);
    }

    const updatedSource: LearnedConcept = {
      ...source,
      relatedConcepts: updatedRelations,
      updatedAt: Date.now(),
      version: source.version + 1,
    };

    this.concepts.set(sourceId, updatedSource);
    return true;
  }

  public async updateConcept(id: string, updates: Partial<LearnedConcept>): Promise<LearnedConcept> {
    const existing = this.concepts.get(id);
    if (!existing) {
      throw new Error(`Concept not found with ID: ${id}`);
    }

    const updated: LearnedConcept = {
      ...existing,
      ...updates,
      id: existing.id,
      version: existing.version + 1,
      createdAt: existing.createdAt,
      updatedAt: Date.now(),
    };

    this.concepts.set(id, updated);
    if (updates.name && updates.name !== existing.name) {
      this.nameToIdIndex.delete(existing.name.toLowerCase().trim());
      this.nameToIdIndex.set(updates.name.toLowerCase().trim(), id);
    }

    return updated;
  }
}
