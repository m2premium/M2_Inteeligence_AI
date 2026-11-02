/**
 * Research Session & Lifecycle Orchestration Manager
 * Controls the 11-stage research lifecycle:
 * REQUEST -> SOURCE DISCOVERY -> RETRIEVE -> EXTRACT -> INDEX -> ANALYZE
 * -> CROSS-CHECK -> VERIFY -> STORE -> RETRIEVE KNOWLEDGE -> CITE/TRACE
 */

import type {
  IResearchSessionManager,
  ResearchLifecycleStage,
  ResearchSessionState,
  ResearchStepRecord,
} from '../contracts/knowledge.js';

export class ResearchSessionManager implements IResearchSessionManager {
  private readonly sessions: Map<string, ResearchSessionState> = new Map();
  private sessionCounter = 1;

  public createSession(query: string, researchGoal: string): ResearchSessionState {
    const sessionId = `rs-${Date.now()}-${this.sessionCounter++}`;
    const initialSession: ResearchSessionState = {
      sessionId,
      query,
      researchGoal,
      currentStage: 'REQUEST',
      status: 'DISCOVERING',
      createdAt: Date.now(),
      stepHistory: [
        {
          stage: 'REQUEST',
          description: `Research session initialized for inquiry: "${query}"`,
          timestamp: Date.now(),
          durationMs: 1,
          verified: true,
        },
      ],
      discoveredSources: [],
      retrievedDocuments: [],
      extractedFacts: [],
      contradictionsFound: [],
      citationsGenerated: [],
    };

    this.sessions.set(sessionId, initialSession);
    return initialSession;
  }

  public getSession(sessionId: string): ResearchSessionState | undefined {
    return this.sessions.get(sessionId);
  }

  public listSessions(): readonly ResearchSessionState[] {
    return Array.from(this.sessions.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  public advanceStage(
    sessionId: string,
    nextStage: ResearchLifecycleStage,
    stepRecord: Omit<ResearchStepRecord, 'timestamp'>
  ): ResearchSessionState {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`ResearchSession '${sessionId}' does not exist.`);
    }

    const newStep: ResearchStepRecord = {
      ...stepRecord,
      timestamp: Date.now(),
    };

    const isFinished = nextStage === 'CITE_TRACE';

    const updated: ResearchSessionState = {
      ...session,
      currentStage: nextStage,
      status: isFinished ? 'COMPLETED' : 'ANALYZING',
      completedAt: isFinished ? Date.now() : session.completedAt,
      stepHistory: [...session.stepHistory, newStep],
    };

    this.sessions.set(sessionId, updated);
    return updated;
  }

  public updateSession(sessionId: string, updates: Partial<ResearchSessionState>): ResearchSessionState {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`ResearchSession '${sessionId}' does not exist.`);
    }

    const updated: ResearchSessionState = {
      ...session,
      ...updates,
    };

    this.sessions.set(sessionId, updated);
    return updated;
  }
}
