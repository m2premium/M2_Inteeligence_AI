/**
 * M2 Global Knowledge & Intelligence System — Phase 10: Answer Intelligence
 * Adapts research synthesis formatting and depth to:
 * - Question type (definition, comparison, historical, clinical, legal, technical)
 * - 4 Explanation Levels: beginner, intermediate, advanced, expert
 * - 9 Epistemic Verification Categories
 */

import type { EpistemicClassification, ExplanationLevel, ResearchMode } from '../contracts/knowledge.js';

export interface ExplanationLevelDirective {
  readonly level: ExplanationLevel;
  readonly audienceLabel: string;
  readonly promptInstruction: string;
  readonly maxJargonDensity: 'low' | 'moderate' | 'high' | 'academic';
}

export const EXPLANATION_LEVEL_DIRECTIVES: Record<ExplanationLevel, ExplanationLevelDirective> = {
  beginner: {
    level: 'beginner',
    audienceLabel: 'Beginner / Everyday Learner',
    promptInstruction:
      'Use clear, everyday language, concrete analogies, step-by-step explanations, and define every technical term on first use.',
    maxJargonDensity: 'low',
  },
  intermediate: {
    level: 'intermediate',
    audienceLabel: 'Intermediate / Practitioner',
    promptInstruction:
      'Balance practical implementation detail with clear conceptual explanations, showing worked examples and real-world trade-offs.',
    maxJargonDensity: 'moderate',
  },
  advanced: {
    level: 'advanced',
    audienceLabel: 'Advanced / Specialist',
    promptInstruction:
      'Deliver rigorous domain terminology, edge-case analysis, formal equations/protocols, and explicit primary-source cross-references.',
    maxJargonDensity: 'high',
  },
  expert: {
    level: 'expert',
    audienceLabel: 'Expert / Principal Researcher',
    promptInstruction:
      'Focus directly on primary empirical data, methodological limitations, statutory/clinical nuances, conflicting literature, and formal citation provenance.',
    maxJargonDensity: 'academic',
  },
};

export interface EpistemicSectionSummary {
  readonly classification: EpistemicClassification;
  readonly count: number;
  readonly statements: readonly string[];
}

export class AnswerIntelligenceFormatter {
  public static getLevelDirective(level?: ExplanationLevel): ExplanationLevelDirective {
    return EXPLANATION_LEVEL_DIRECTIVES[level || 'intermediate'];
  }

  public static inferRecommendedFormat(query: string, mode: ResearchMode): string {
    const q = (query || '').toLowerCase();
    if (mode === 'comparative' || /\b(vs|versus|compare|difference\s+between|comparison|bambanci)\b/i.test(q)) {
      return 'Comparative Matrix + Key Differentiators + Evidence Breakdown';
    }
    if (mode === 'historical' || /\b(history|timeline|century|origin|tarihi|yaushe)\b/i.test(q)) {
      return 'Chronological Timeline + Primary Evidence + Historiographical Perspectives';
    }
    if (mode === 'legal' || /\b(law|section|constitution|sharia|court|doka|tsarin\s+mulki)\b/i.test(q)) {
      return 'Jurisdiction & Version Status + Statutory/Jurisprudential Text + Legal Reference Disclaimer';
    }
    if (mode === 'technical' || /\b(how\s+to|install|debug|formula|code|steps|yadda\s+ake|gyara)\b/i.test(q)) {
      return 'Prerequisites & Safety Checks + Ordered Technical Steps + Verification';
    }
    return 'Direct Executive Summary + Categorized Evidence + Knowledge Gaps & Citations';
  }

  public static buildPromptAdaptationAddon(options: {
    readonly explanationLevel?: ExplanationLevel;
    readonly researchMode?: ResearchMode;
    readonly query?: string;
  }): string {
    const directive = this.getLevelDirective(options.explanationLevel);
    const mode = options.researchMode || 'deep';
    const format = this.inferRecommendedFormat(options.query || '', mode);

    return `ADAPTIVE ANSWER INTELLIGENCE:
- Explanation Level (${directive.audienceLabel}): ${directive.promptInstruction}
- Recommended Structure: ${format}
- Epistemic Discipline: Label verified official records, peer-reviewed studies, multi-source corroboration, single-source claims, historical facts, expert interpretations, unverified claims, conflicting evidence, and AI-generated inferences distinctly. Never invent citations or fake percentages.`;
  }
}
