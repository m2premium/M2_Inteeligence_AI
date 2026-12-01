/**
 * M2 Intelligence AI — Development Environment Intake Queue & Return-to-Chat Bridge
 * Persists pushed CMD instructions, JSON configs, code snippets, and chat plans sent from
 * any conversation into the permanent "Development Environment" workspace, and remembers
 * the exact source chat so users can always "Go Back to Chat" after previewing.
 */

import type { StructuredTaskPackage } from './M2ChatTaskExtractionEngine.js';

export type DevIntakeKind = 'cmd' | 'json' | 'code' | 'chat_plan';

export interface DevIntakeItem {
  id: string;
  sourceChatId: string;
  sourceChatTitle: string;
  kind: DevIntakeKind;
  title: string;
  language: string;
  content: string;
  taskPackage?: StructuredTaskPackage;
  createdAt: number;
}

const INTAKE_STORAGE_KEY = 'm2_dev_intake_queue_v1';
const MAX_INTAKE_ITEMS = 40;

class DevEnvironmentBusImpl {
  private items: DevIntakeItem[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const raw = localStorage.getItem(INTAKE_STORAGE_KEY);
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
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      localStorage.setItem(INTAKE_STORAGE_KEY, JSON.stringify(this.items.slice(0, MAX_INTAKE_ITEMS)));
    } catch {}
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
    taskPackage: StructuredTaskPackage;
  }): DevIntakeItem {
    const pkg = params.taskPackage;
    return this.pushItem({
      sourceChatId: params.sourceChatId,
      sourceChatTitle: params.sourceChatTitle,
      kind: pkg.payloadKind,
      title: pkg.taskTitle,
      language: pkg.payloadKind,
      content: pkg.executableInstruction,
      taskPackage: pkg,
    });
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
    if (lang === 'json' || ((body.startsWith('{') || body.startsWith('[')) && (() => {
      try {
        JSON.parse(body);
        return true;
      } catch {
        return false;
      }
    })())) {
      return 'json';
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
