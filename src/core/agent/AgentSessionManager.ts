/**
 * Agent Session & History Manager (Phase 3 Subsystem 11)
 * Tracks active and historical agent tasks across isolated multi-turn sessions.
 */

import type { AgentSessionRecord, IAgentSessionManager } from '../contracts/agent.js';

export class AgentSessionManager implements IAgentSessionManager {
  private readonly sessions: Map<string, AgentSessionRecord> = new Map();

  constructor() {
    // Create initial default session
    this.createSession('Default Agent Workspace Session');
  }

  public createSession(name: string = 'Autonomous Agent Session'): AgentSessionRecord {
    const sessionId = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const session: AgentSessionRecord = {
      sessionId,
      sessionName: name,
      historicalTaskIds: [],
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  public getSession(sessionId: string): AgentSessionRecord | undefined {
    return this.sessions.get(sessionId);
  }

  public listSessions(): readonly AgentSessionRecord[] {
    return Array.from(this.sessions.values()).sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }

  public attachTaskToSession(sessionId: string, taskId: string): void {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Agent session "${sessionId}" not found.`);
    }

    const updated: AgentSessionRecord = {
      ...session,
      activeTaskId: taskId,
      historicalTaskIds: session.historicalTaskIds.includes(taskId)
        ? session.historicalTaskIds
        : [...session.historicalTaskIds, taskId],
      lastActiveAt: Date.now(),
    };
    this.sessions.set(sessionId, updated);
  }
}
