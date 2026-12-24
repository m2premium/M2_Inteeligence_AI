/**
 * M2 Intelligence AI — Development Environment Intake Queue & Return-to-Chat Bridge
 * Persists pushed CMD instructions, JSON configs, code snippets, and chat plans sent from
 * any conversation into the permanent "Development Environment" workspace, and remembers
 * the exact source chat so users can always "Go Back to Chat" after previewing.
 */

import type { StructuredTaskPackage } from './M2ChatTaskExtractionEngine.js';
import { TaskContinuityEngine, type DevelopmentTaskRecord } from './TaskContinuityEngine.js';
import { UnifiedStudioEngine } from './UnifiedStudioEngine.js';
import { type CmdDuplicateResult } from './cmdDuplicateDetector.js';

export type DevIntakeKind = 'cmd' | 'json' | 'code' | 'chat_plan';

export interface DevIntakeItem {
  id: string;
  taskId?: string;
  targetProjectId?: string | null;
  sourceChatId: string;
  sourceChatTitle: string;
  sourceMessageId?: string;
  kind: DevIntakeKind;
  title: string;
  language: string;
  content: string;
  taskPackage?: StructuredTaskPackage;
  deduplicated?: boolean;
  duplicateWarning?: CmdDuplicateResult;
  createdAt: number;
}

const INTAKE_STORAGE_KEY = 'm2_dev_intake_queue_v1';
const MAX_INTAKE_ITEMS = 40;

function readStorage(key: string): string | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    return ls ? ls.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    if (ls) ls.setItem(key, value);
  } catch {}
}

class DevEnvironmentBusImpl {
  private items: DevIntakeItem[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  public reloadFromStorage(): void {
    this.items = [];
    this.load();
    this.notify();
  }

  public resetForTests(): void {
    this.items = [];
    writeStorage(INTAKE_STORAGE_KEY, JSON.stringify([]));
    this.notify();
  }

  private load(): void {
    try {
      const raw = readStorage(INTAKE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.items = parsed.filter(
          (x): x is DevIntakeItem => Boolean(x && typeof x.id === 'string' && typeof x.content === 'string')
        );
      }
    } catch {
      this.items = [];
    }
  }

  private save(): void {
    writeStorage(INTAKE_STORAGE_KEY, JSON.stringify(this.items.slice(0, MAX_INTAKE_ITEMS)));
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {}
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getItems(): readonly DevIntakeItem[] {
    return this.items;
  }

  public pushItem(input: Omit<DevIntakeItem, 'id' | 'createdAt'>): DevIntakeItem {
    // Only collapse when explicitly updating the exact same taskId
    const existingIdx = input.taskId ? this.items.findIndex((i) => i.taskId === input.taskId) : -1;

    if (existingIdx >= 0) {
      const updated: DevIntakeItem = {
        ...this.items[existingIdx],
        ...input,
        deduplicated: false,
        duplicateWarning: undefined,
        createdAt: this.items[existingIdx].createdAt,
      };
      this.items = [
        updated,
        ...this.items.filter((_, idx) => idx !== existingIdx),
      ].slice(0, MAX_INTAKE_ITEMS);
      this.save();
      return updated;
    }

    const item: DevIntakeItem = {
      ...input,
      id: `intake_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };
    this.items = [item, ...this.items].slice(0, MAX_INTAKE_ITEMS);
    this.save();
    return item;
  }

  public pushTaskPackage(params: {
    sourceChatId: string;
    sourceChatTitle: string;
    sourceMessageId?: string;
    taskPackage: StructuredTaskPackage;
  }): { item: DevIntakeItem; task: DevelopmentTaskRecord; deduplicated: boolean; duplicateWarning?: CmdDuplicateResult } {
    const pkg = params.taskPackage;
    const project = pkg.projectId ? UnifiedStudioEngine.getProjectById(pkg.projectId) : null;
    const { task, deduplicated } = TaskContinuityEngine.createOrMergeFromTaskPackage({
      taskPackage: pkg,
      project,
      sourceChatId: params.sourceChatId,
      sourceChatTitle: params.sourceChatTitle,
      sourceMessageId: params.sourceMessageId,
      initiator: 'user',
    });

    const item = this.pushItem({
      taskId: task.taskId,
      targetProjectId: task.projectId,
      sourceChatId: params.sourceChatId,
      sourceChatTitle: params.sourceChatTitle,
      sourceMessageId: params.sourceMessageId,
      kind: pkg.payloadKind,
      title: task.title,
      language: pkg.payloadKind,
      content: task.executableInstruction,
      taskPackage: pkg,
      deduplicated: false,
      duplicateWarning: undefined,
    });

    return { item, task, deduplicated, duplicateWarning: undefined };
  }

  public removeItem(id: string): void {
    this.items = this.items.filter((i) => i.id !== id);
    this.save();
  }

  public detectKind(language: string, content: string): DevIntakeKind {
    const lang = (language || '').toLowerCase().trim();
    const body = (content || '').trim();
    if (lang === 'cmd' || lang === 'm2cmd' || lang === 'command' || /\bM2-CMD-/i.test(body)) {
      return 'cmd';
    }
    const isValidJsonBody = (() => {
      if (!(body.startsWith('{') || body.startsWith('['))) return false;
      try {
        JSON.parse(body);
        return true;
      } catch {
        return false;
      }
    })();
    if (isValidJsonBody) {
      return 'json';
    }
    if (lang === 'json' && body.length > 0) {
      // Labeled json but not valid JSON (often prose/CMD instructions wrapped in a ```json fence)
      return 'cmd';
    }
    if (lang && lang !== 'text' && lang !== 'markdown') {
      return 'code';
    }
    if (/```[a-z0-9_-]*\n/i.test(body)) {
      return 'code';
    }
    return 'chat_plan';
  }
}

export const DevEnvironmentBus = new DevEnvironmentBusImpl();
