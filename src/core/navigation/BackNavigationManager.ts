/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * M2 Intelligence AI - Universal Back Navigation & History Manager
 *
 * Single source of truth for step-by-step Back/Forward navigation across:
 * - Native device Back button & edge-swipe gestures (via Browser History API)
 * - Browser Back / Forward buttons (`popstate`)
 * - Desktop `Escape` key for overlays/dialogs/drawers/popovers
 * - In-app visible Back / Close icons
 *
 * Priority Order (highest -> lowest):
 *   modal (70) > popover (60) > preview (55) > drawer_panel (45) > drawer (40)
 *   > subview (30) > auth_step (25) > tab (20) > module (10) > root (0)
 */

export type NavTier =
  | 'modal'
  | 'popover'
  | 'preview'
  | 'drawer_panel'
  | 'drawer'
  | 'subview'
  | 'auth_step'
  | 'tab'
  | 'module';

export const NAV_TIER_PRIORITY: Record<NavTier, number> = {
  modal: 70,
  popover: 60,
  preview: 55,
  drawer_panel: 45,
  drawer: 40,
  subview: 30,
  auth_step: 25,
  tab: 20,
  module: 10,
};

export const OVERLAY_MIN_PRIORITY = NAV_TIER_PRIORITY.drawer; // 40..70

export interface NavGuardResult {
  blocked: boolean;
  kind: 'unsaved' | 'transaction';
  title: string;
  message: string;
  stayLabel?: string;
  leaveLabel?: string;
  /**
   * When false (e.g. a critical financial/blocking server write), the user is
   * shown a status-safe notice with only "Stay & Wait" until the operation finishes
   * or settles safely. Defaults to true for unsaved forms.
   */
  allowConfirmLeave?: boolean;
}

export interface NavEntry {
  id: string;
  tier: NavTier;
  label: string;
  /**
   * 'overlay': active while component/overlay is open (must be closed before underlying screens).
   * 'route': logical screen/tab/subview step preserved across module transitions.
   */
  kind: 'overlay' | 'route';
  onBack: () => void;
  onForward?: () => void;
  guardCheck?: () => NavGuardResult | null;
  dismissOnEscape?: boolean;
  metadata?: Record<string, unknown>;
}

interface InternalNavEntry extends NavEntry {
  priority: number;
  seq: number;
}

export interface PendingBackConfirmation {
  entryId: string;
  kind: 'unsaved' | 'transaction';
  title: string;
  message: string;
  stayLabel: string;
  leaveLabel: string;
  allowConfirmLeave: boolean;
  onStay: () => void;
  onConfirmLeave?: () => void;
}

export interface HistoryAdapter {
  getState: () => unknown;
  pushState: (data: unknown, unused: string, url?: string | null) => void;
  replaceState: (data: unknown, unused: string, url?: string | null) => void;
  back: () => void;
  forward: () => void;
  addPopStateListener: (cb: (event: { state: unknown }) => void) => () => void;
  addKeyDownListener?: (cb: (event: KeyboardEventLike) => void) => () => void;
  addBeforeUnloadListener?: (cb: (event: BeforeUnloadEventLike) => void) => () => void;
}

export interface KeyboardEventLike {
  key: string;
  defaultPrevented?: boolean;
  repeat?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  target?: { tagName?: string; isContentEditable?: boolean } | null;
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

export interface BeforeUnloadEventLike {
  preventDefault: () => void;
  returnValue: string;
}

interface HistoryMarker {
  __m2Nav: true;
  depth: number;
  entryId: string;
}

function isHistoryMarker(val: unknown): val is HistoryMarker {
  return Boolean(
    val &&
      typeof val === 'object' &&
      (val as HistoryMarker).__m2Nav === true &&
      typeof (val as HistoryMarker).depth === 'number'
  );
}

function createBrowserHistoryAdapter(): HistoryAdapter | null {
  if (typeof window === 'undefined' || typeof window.history === 'undefined') {
    return null;
  }

  return {
    getState: () => {
      try {
        return window.history.state;
      } catch {
        return null;
      }
    },
    pushState: (data, unused, url) => {
      try {
        window.history.pushState(data, unused, url ?? undefined);
      } catch {
        // Ignore restricted iframe history errors safely
      }
    },
    replaceState: (data, unused, url) => {
      try {
        window.history.replaceState(data, unused, url ?? undefined);
      } catch {
        // Ignore restricted iframe history errors safely
      }
    },
    back: () => {
      try {
        window.history.back();
      } catch {
        // Ignore safely
      }
    },
    forward: () => {
      try {
        window.history.forward();
      } catch {
        // Ignore safely
      }
    },
    addPopStateListener: (cb) => {
      const handler = (ev: PopStateEvent) => cb({ state: ev.state });
      window.addEventListener('popstate', handler);
      return () => window.removeEventListener('popstate', handler);
    },
    addKeyDownListener: (cb) => {
      const handler = (ev: KeyboardEvent) => cb(ev as unknown as KeyboardEventLike);
      window.addEventListener('keydown', handler);
      return () => window.removeEventListener('keydown', handler);
    },
    addBeforeUnloadListener: (cb) => {
      const handler = (ev: BeforeUnloadEvent) => cb(ev as unknown as BeforeUnloadEventLike);
      window.addEventListener('beforeunload', handler);
      return () => window.removeEventListener('beforeunload', handler);
    },
  };
}

export class MemoryHistoryAdapter implements HistoryAdapter {
  private entries: Array<{ state: unknown; url?: string | null }> = [{ state: null, url: '/' }];
  private index = 0;
  private popListeners = new Set<(event: { state: unknown }) => void>();
  private keyListeners = new Set<(event: KeyboardEventLike) => void>();

  getState(): unknown {
    return this.entries[this.index]?.state ?? null;
  }

  getLength(): number {
    return this.entries.length;
  }

  getIndex(): number {
    return this.index;
  }

  pushState(data: unknown, _unused: string, url?: string | null): void {
    this.entries = this.entries.slice(0, this.index + 1);
    this.entries.push({ state: data, url: url ?? this.entries[this.index]?.url });
    this.index = this.entries.length - 1;
  }

  replaceState(data: unknown, _unused: string, url?: string | null): void {
    this.entries[this.index] = { state: data, url: url ?? this.entries[this.index]?.url };
  }

  back(): void {
    if (this.index <= 0) return;
    this.index -= 1;
    const state = this.entries[this.index].state;
    for (const cb of [...this.popListeners]) {
      cb({ state });
    }
  }

  forward(): void {
    if (this.index >= this.entries.length - 1) return;
    this.index += 1;
    const state = this.entries[this.index].state;
    for (const cb of [...this.popListeners]) {
      cb({ state });
    }
  }

  dispatchEscape(): void {
    const ev: KeyboardEventLike = {
      key: 'Escape',
      preventDefault: () => {},
      stopPropagation: () => {},
    };
    for (const cb of [...this.keyListeners]) {
      cb(ev);
    }
  }

  addPopStateListener(cb: (event: { state: unknown }) => void): () => void {
    this.popListeners.add(cb);
    return () => this.popListeners.delete(cb);
  }

  addKeyDownListener(cb: (event: KeyboardEventLike) => void): () => void {
    this.keyListeners.add(cb);
    return () => this.keyListeners.delete(cb);
  }
}

export interface BackManagerSnapshot {
  overlays: ReadonlyArray<Pick<InternalNavEntry, 'id' | 'tier' | 'label' | 'priority' | 'seq'>>;
  routes: ReadonlyArray<Pick<InternalNavEntry, 'id' | 'tier' | 'label' | 'priority' | 'seq'>>;
  forwardDepth: number;
  historyDepth: number;
  canGoBack: boolean;
  canGoForward: boolean;
  pendingConfirmation: PendingBackConfirmation | null;
}

type Listener = (snapshot: BackManagerSnapshot) => void;

export class BackNavigationManager {
  private static instance: BackNavigationManager | null = null;

  static getInstance(): BackNavigationManager {
    if (!BackNavigationManager.instance) {
      BackNavigationManager.instance = new BackNavigationManager(createBrowserHistoryAdapter());
    }
    return BackNavigationManager.instance;
  }

  /** Creates an isolated instance for automated tests without mutating global singleton */
  static createTestInstance(adapter?: HistoryAdapter | null): BackNavigationManager {
    return new BackNavigationManager(adapter ?? new MemoryHistoryAdapter());
  }

  private adapter: HistoryAdapter | null;
  private overlays: InternalNavEntry[] = [];
  private routes: InternalNavEntry[] = [];
  private forwardStack: InternalNavEntry[] = [];
  private screenState = new Map<string, Record<string, unknown>>();
  private scrollPositions = new Map<string, number>();
  private seqCounter = 0;
  private historyDepth = 0;
  private silentPopQueue = 0;
  private silentPopResetTimer: ReturnType<typeof setTimeout> | null = null;
  private syncScheduled = false;
  private isHandlingPop = false;
  private rootExitGuardEnabled = false;
  private rootExitArmedUntil = 0;
  private onRootBackHint: (() => void) | null = null;
  private pendingConfirmation: PendingBackConfirmation | null = null;
  private listeners = new Set<Listener>();
  private screenStateListeners = new Map<string, Set<(val: unknown) => void>>();
  private cleanups: Array<() => void> = [];
  private syncTimerMode: 'microtask' | 'immediate' = 'microtask';

  private constructor(adapter: HistoryAdapter | null) {
    this.adapter = adapter;
    if (adapter && typeof window === 'undefined') {
      // In synchronous unit-test environments without DOM StrictMode double-mounts, flush immediately
      this.syncTimerMode = 'immediate';
    }
    this.attachAdapterListeners();
  }

  /** Exposed for tests that want synchronous history flush */
  setImmediateSync(immediate: boolean): void {
    this.syncTimerMode = immediate ? 'immediate' : 'microtask';
  }

  destroy(): void {
    if (this.silentPopResetTimer) {
      clearTimeout(this.silentPopResetTimer);
      this.silentPopResetTimer = null;
    }
    for (const cleanup of this.cleanups) {
      try {
        cleanup();
      } catch {
        // ignore
      }
    }
    this.cleanups = [];
    this.listeners.clear();
  }

  /**
   * Enables Android/PWA-style double-back-to-exit protection at the root screen.
   * First Back press shows a subtle toast hint and stays inside the app;
   * a second Back press within `windowMs` lets the browser/OS exit naturally.
   */
  enableRootExitGuard(onHint: () => void): () => void {
    this.rootExitGuardEnabled = true;
    this.onRootBackHint = onHint;
    if (this.adapter && this.totalLogicalDepth === 0 && this.historyDepth === 0) {
      this.adapter.pushState(
        { __m2Nav: true, depth: 0, entryId: 'root_guard' } satisfies HistoryMarker,
        ''
      );
    }
    return () => {
      this.rootExitGuardEnabled = false;
      this.onRootBackHint = null;
      this.rootExitArmedUntil = 0;
    };
  }

  /** Clears stale silent pop counters if a browser coalesces or drops a programmatic history.back() */
  private scheduleSilentPopSafetyReset(): void {
    if (this.silentPopResetTimer) {
      clearTimeout(this.silentPopResetTimer);
    }
    this.silentPopResetTimer = setTimeout(() => {
      this.silentPopQueue = 0;
      this.silentPopResetTimer = null;
    }, 450);
  }

  private attachAdapterListeners(): void {
    if (!this.adapter) return;

    const existingState = this.adapter.getState();
    if (!isHistoryMarker(existingState)) {
      this.adapter.replaceState({ __m2Nav: true, depth: 0, entryId: 'root' } satisfies HistoryMarker, '');
      this.historyDepth = 0;
    } else {
      // Preserve marker continuity across hot/re-mounted roots, reset depth to root on fresh boot
      this.adapter.replaceState({ __m2Nav: true, depth: 0, entryId: 'root' } satisfies HistoryMarker, '');
      this.historyDepth = 0;
    }

    this.cleanups.push(
      this.adapter.addPopStateListener((event) => {
        this.handlePopState(event.state);
      })
    );

    if (this.adapter.addKeyDownListener) {
      this.cleanups.push(
        this.adapter.addKeyDownListener((event) => {
          this.handleKeyDown(event);
        })
      );
    }

    if (this.adapter.addBeforeUnloadListener) {
      this.cleanups.push(
        this.adapter.addBeforeUnloadListener((event) => {
          const blockingGuard = this.findActiveBlockingGuard();
          if (blockingGuard) {
            event.preventDefault();
            event.returnValue = blockingGuard.message;
          }
        })
      );
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): BackManagerSnapshot {
    return {
      overlays: this.overlays.map(({ id, tier, label, priority, seq }) => ({
        id,
        tier,
        label,
        priority,
        seq,
      })),
      routes: this.routes.map(({ id, tier, label, priority, seq }) => ({
        id,
        tier,
        label,
        priority,
        seq,
      })),
      forwardDepth: this.forwardStack.length,
      historyDepth: this.historyDepth,
      canGoBack: this.overlays.length > 0 || this.routes.length > 0,
      canGoForward: this.forwardStack.length > 0,
      pendingConfirmation: this.pendingConfirmation,
    };
  }

  private notify(): void {
    const snap = this.getSnapshot();
    for (const listener of [...this.listeners]) {
      listener(snap);
    }
  }

  private get totalLogicalDepth(): number {
    return this.overlays.length + this.routes.length;
  }

  private scheduleHistorySync(): void {
    if (!this.adapter) return;
    if (this.syncTimerMode === 'immediate') {
      this.flushHistorySync();
      return;
    }
    if (this.syncScheduled) return;
    this.syncScheduled = true;
    queueMicrotask(() => {
      this.syncScheduled = false;
      this.flushHistorySync();
    });
  }

  private flushHistorySync(): void {
    if (!this.adapter || this.isHandlingPop) return;

    const targetDepth = this.totalLogicalDepth;
    const topEntry = this.peekTopEntry();
    const markerId = topEntry?.id ?? 'root';

    if (targetDepth > this.historyDepth) {
      while (this.historyDepth < targetDepth) {
        this.historyDepth += 1;
        this.adapter.pushState(
          {
            __m2Nav: true,
            depth: this.historyDepth,
            entryId: this.historyDepth === targetDepth ? markerId : `step_${this.historyDepth}`,
          } satisfies HistoryMarker,
          ''
        );
      }
    } else if (targetDepth < this.historyDepth) {
      const delta = this.historyDepth - targetDepth;
      this.silentPopQueue += delta;
      this.historyDepth = targetDepth;
      this.scheduleSilentPopSafetyReset();
      for (let i = 0; i < delta; i += 1) {
        this.adapter.back();
      }
    } else {
      const currentState = this.adapter.getState();
      if (!isHistoryMarker(currentState) || currentState.entryId !== markerId) {
        this.adapter.replaceState(
          { __m2Nav: true, depth: this.historyDepth, entryId: markerId } satisfies HistoryMarker,
          ''
        );
      }
    }
  }

  /** Registers an active overlay (modal, popover, preview, drawer, panel) */
  registerOverlay(entry: Omit<NavEntry, 'kind'>): void {
    const priority = NAV_TIER_PRIORITY[entry.tier];
    const existingIdx = this.overlays.findIndex((o) => o.id === entry.id);

    if (existingIdx !== -1) {
      // Deduplicate: update callbacks/guards without pushing duplicate history frame
      const prev = this.overlays[existingIdx];
      this.overlays[existingIdx] = {
        ...entry,
        kind: 'overlay',
        priority,
        seq: prev.seq,
      };
      this.notify();
      return;
    }

    this.seqCounter += 1;
    this.overlays.push({
      ...entry,
      kind: 'overlay',
      priority,
      seq: this.seqCounter,
    });
    this.forwardStack = [];
    this.scheduleHistorySync();
    this.notify();
  }

  /** Unregisters an overlay when it closes programmatically or unmounts */
  unregisterOverlay(id: string): void {
    const idx = this.overlays.findIndex((o) => o.id === id);
    if (idx === -1) return;

    this.overlays.splice(idx, 1);
    if (this.pendingConfirmation?.entryId === id) {
      this.pendingConfirmation = null;
    }
    this.scheduleHistorySync();
    this.notify();
  }

  /** Pushes or updates a route/tab/subview step cleanly with duplicate prevention */
  pushRoute(entry: Omit<NavEntry, 'kind'>): void {
    const priority = NAV_TIER_PRIORITY[entry.tier];
    const top = this.routes[this.routes.length - 1];

    // Prevent consecutive duplicate navigation frames
    if (top && top.id === entry.id) {
      this.routes[this.routes.length - 1] = {
        ...entry,
        kind: 'route',
        priority,
        seq: top.seq,
      };
      this.notify();
      return;
    }

    // If re-entering an already-stacked route id, hoist/replace instead of looping endlessly
    const existingIdx = this.routes.findIndex((r) => r.id === entry.id);
    if (existingIdx !== -1) {
      this.routes.splice(existingIdx, 1);
    }

    this.seqCounter += 1;
    this.routes.push({
      ...entry,
      kind: 'route',
      priority,
      seq: this.seqCounter,
    });
    this.forwardStack = [];
    this.scheduleHistorySync();
    this.notify();
  }

  /** Updates callbacks/guards of an existing route step without changing position */
  updateRouteCallbacks(
    id: string,
    updates: Partial<Pick<NavEntry, 'onBack' | 'onForward' | 'guardCheck' | 'label' | 'metadata'>>
  ): void {
    const found = this.routes.find((r) => r.id === id);
    if (!found) return;
    Object.assign(found, updates);
  }

  /** Removes a route step directly (e.g., when returning to root via explicit Home/Reset) */
  removeRoute(id: string): void {
    const idx = this.routes.findIndex((r) => r.id === id);
    if (idx === -1) return;
    this.routes.splice(idx, 1);
    if (this.pendingConfirmation?.entryId === id) {
      this.pendingConfirmation = null;
    }
    this.scheduleHistorySync();
    this.notify();
  }

  /** Removes all route steps matching a prefix or predicate (e.g. clearing tabs on sign-out) */
  clearRoutesMatching(predicate: (entry: NavEntry) => boolean): void {
    const before = this.routes.length;
    this.routes = this.routes.filter((r) => !predicate(r));
    if (this.routes.length !== before) {
      this.scheduleHistorySync();
      this.notify();
    }
  }

  /** Clears entire navigation history (used when signing out or full session reset) */
  resetAll(): void {
    this.overlays = [];
    this.routes = [];
    this.forwardStack = [];
    this.pendingConfirmation = null;
    this.scheduleHistorySync();
    this.notify();
  }

  /** Preserves per-screen / per-module UI state (tabs, search queries, filters, pagination) */
  setScreenState<T>(screenId: string, key: string, value: T): void {
    const existing = this.screenState.get(screenId) ?? {};
    existing[key] = value;
    this.screenState.set(screenId, existing);
    const channel = `${screenId}::${key}`;
    const subs = this.screenStateListeners.get(channel);
    if (subs) {
      for (const cb of [...subs]) {
        cb(value);
      }
    }
  }

  subscribeScreenState<T>(screenId: string, key: string, cb: (value: T) => void): () => void {
    const channel = `${screenId}::${key}`;
    let subs = this.screenStateListeners.get(channel);
    if (!subs) {
      subs = new Set();
      this.screenStateListeners.set(channel, subs);
    }
    const wrapped = cb as (val: unknown) => void;
    subs.add(wrapped);
    return () => {
      subs?.delete(wrapped);
      if (subs && subs.size === 0) {
        this.screenStateListeners.delete(channel);
      }
    };
  }

  getScreenState<T>(screenId: string, key: string, fallback: T): T {
    const existing = this.screenState.get(screenId);
    if (!existing || !(key in existing)) return fallback;
    return existing[key] as T;
  }

  saveScroll(key: string, scrollTop: number): void {
    this.scrollPositions.set(key, Math.max(0, scrollTop));
  }

  getScroll(key: string): number {
    return this.scrollPositions.get(key) ?? 0;
  }

  /** Returns highest-priority overlay first, else latest route step */
  peekTopEntry(): InternalNavEntry | null {
    if (this.overlays.length > 0) {
      return this.getTopOverlay();
    }
    if (this.routes.length > 0) {
      return this.routes[this.routes.length - 1];
    }
    return null;
  }

  private getTopOverlay(): InternalNavEntry | null {
    if (this.overlays.length === 0) return null;
    let best = this.overlays[0];
    for (let i = 1; i < this.overlays.length; i += 1) {
      const candidate = this.overlays[i];
      if (
        candidate.priority > best.priority ||
        (candidate.priority === best.priority && candidate.seq > best.seq)
      ) {
        best = candidate;
      }
    }
    return best;
  }

  private findActiveBlockingGuard(): NavGuardResult | null {
    for (let i = this.overlays.length - 1; i >= 0; i -= 1) {
      const g = this.overlays[i].guardCheck?.();
      if (g?.blocked) return g;
    }
    for (let i = this.routes.length - 1; i >= 0; i -= 1) {
      const g = this.routes[i].guardCheck?.();
      if (g?.blocked) return g;
    }
    return null;
  }

  /**
   * Unified user-triggered Back action (shared by visible Back icons, Close buttons, and tests).
   * Respects priority order & unsaved/transaction guards. Returns true if an action or prompt occurred.
   */
  requestBack(specificEntryId?: string): boolean {
    if (this.pendingConfirmation) {
      return true;
    }

    const target = specificEntryId
      ? this.overlays.find((o) => o.id === specificEntryId) ??
        this.routes.find((r) => r.id === specificEntryId) ??
        null
      : this.peekTopEntry();

    if (!target) {
      return false;
    }

    const guard = target.guardCheck?.();
    if (guard?.blocked) {
      this.openSafetyConfirmation(target, guard, false);
      return true;
    }

    // If synced with browser history at matching depth and closing the natural top, drive via adapter.back()
    // so browser Forward stack and hardware/browser history stay 100% consistent.
    if (this.adapter && !specificEntryId && this.historyDepth > 0) {
      this.flushHistorySync();
      this.adapter.back();
      return true;
    }

    return this.executeBackOnEntry(target, false);
  }

  /** Closes an overlay cleanly without prompting for unsaved data (e.g. immediately after form submit) */
  dismissSafely(id: string): void {
    const idx = this.overlays.findIndex((o) => o.id === id);
    if (idx !== -1) {
      const entry = this.overlays[idx];
      this.overlays.splice(idx, 1);
      if (this.pendingConfirmation?.entryId === id) {
        this.pendingConfirmation = null;
      }
      entry.onBack();
      this.scheduleHistorySync();
      this.notify();
      return;
    }
    const rIdx = this.routes.findIndex((r) => r.id === id);
    if (rIdx !== -1) {
      const entry = this.routes[rIdx];
      this.routes.splice(rIdx, 1);
      if (this.pendingConfirmation?.entryId === id) {
        this.pendingConfirmation = null;
      }
      entry.onBack();
      this.scheduleHistorySync();
      this.notify();
    }
  }

  requestForward(): boolean {
    if (!this.adapter || this.forwardStack.length === 0) return false;
    this.adapter.forward();
    return true;
  }

  private openSafetyConfirmation(
    target: InternalNavEntry,
    guard: NavGuardResult,
    fromPopState: boolean
  ): void {
    const allowLeave = guard.allowConfirmLeave ?? guard.kind === 'unsaved';

    // If triggered by browser/device popstate, restore the interrupted history depth frame silently
    if (fromPopState && this.adapter) {
      this.historyDepth = this.totalLogicalDepth;
      this.adapter.pushState(
        { __m2Nav: true, depth: this.historyDepth, entryId: target.id } satisfies HistoryMarker,
        ''
      );
    }

    this.pendingConfirmation = {
      entryId: target.id,
      kind: guard.kind,
      title: guard.title,
      message: guard.message,
      stayLabel: guard.stayLabel ?? (guard.kind === 'transaction' ? 'Stay & Monitor' : 'Keep Editing'),
      leaveLabel:
        guard.leaveLabel ??
        (guard.kind === 'transaction' ? 'Leave Safely' : 'Discard Changes'),
      allowConfirmLeave: allowLeave,
      onStay: () => {
        this.pendingConfirmation = null;
        this.notify();
      },
      onConfirmLeave: allowLeave
        ? () => {
            this.pendingConfirmation = null;
            this.executeBackOnEntry(target, false);
            this.scheduleHistorySync();
            this.notify();
          }
        : undefined,
    };
    this.notify();
  }

  private executeBackOnEntry(target: InternalNavEntry, fromPopState: boolean): boolean {
    if (target.kind === 'overlay') {
      const idx = this.overlays.findIndex((o) => o.id === target.id);
      if (idx === -1) return false;
      this.overlays.splice(idx, 1);
    } else {
      const idx = this.routes.findIndex((r) => r.id === target.id);
      if (idx === -1) return false;
      this.routes.splice(idx, 1);
    }

    if (target.onForward) {
      this.forwardStack.push(target);
    }

    const prevHandlingPop = this.isHandlingPop;
    if (fromPopState) {
      this.isHandlingPop = true;
    }

    try {
      target.onBack();
    } finally {
      this.isHandlingPop = prevHandlingPop;
    }

    if (!fromPopState) {
      this.scheduleHistorySync();
    }
    this.notify();
    return true;
  }

  private handlePopState(state: unknown): void {
    const incomingDepth = isHistoryMarker(state) ? state.depth : 0;

    if (this.silentPopQueue > 0) {
      // Only swallow popstate events that match our programmatic back() target depth.
      // If the user genuinely navigated deeper backward, never eat their gesture.
      if (incomingDepth >= this.historyDepth) {
        this.silentPopQueue -= 1;
        if (this.silentPopQueue === 0 && this.silentPopResetTimer) {
          clearTimeout(this.silentPopResetTimer);
          this.silentPopResetTimer = null;
        }
        return;
      }
      this.silentPopQueue = 0;
      if (this.silentPopResetTimer) {
        clearTimeout(this.silentPopResetTimer);
        this.silentPopResetTimer = null;
      }
    }

    // Root double-back-to-exit guard for phones & installed PWAs
    if (
      this.rootExitGuardEnabled &&
      this.totalLogicalDepth === 0 &&
      !this.pendingConfirmation &&
      incomingDepth <= 0
    ) {
      const now = Date.now();
      if (now < this.rootExitArmedUntil) {
        // Second press within window: allow natural exit
        this.rootExitArmedUntil = 0;
        this.adapter?.back();
        return;
      }
      this.rootExitArmedUntil = now + 2200;
      this.adapter?.pushState(
        { __m2Nav: true, depth: 0, entryId: 'root_guard' } satisfies HistoryMarker,
        ''
      );
      this.historyDepth = 0;
      this.onRootBackHint?.();
      this.notify();
      return;
    }

    // Detect Forward navigation
    if (incomingDepth > this.historyDepth && this.forwardStack.length > 0) {
      const restore = this.forwardStack.pop()!;
      this.historyDepth = incomingDepth;
      this.seqCounter += 1;
      const restoredEntry: InternalNavEntry = { ...restore, seq: this.seqCounter };
      if (restoredEntry.kind === 'overlay') {
        this.overlays.push(restoredEntry);
      } else {
        this.routes.push(restoredEntry);
      }
      this.isHandlingPop = true;
      try {
        restoredEntry.onForward?.();
      } finally {
        this.isHandlingPop = false;
      }
      this.notify();
      return;
    }

    // Backward navigation (`popstate` from Android/iOS Back, Edge-Swipe, or Browser Back)
    if (this.pendingConfirmation) {
      // Keep current confirmation open & prevent skipping history while modal prompt is active
      if (this.adapter) {
        this.adapter.pushState(
          {
            __m2Nav: true,
            depth: this.totalLogicalDepth,
            entryId: this.pendingConfirmation.entryId,
          } satisfies HistoryMarker,
          ''
        );
        this.historyDepth = this.totalLogicalDepth;
      }
      return;
    }

    const stepsRequested = Math.max(1, this.historyDepth - incomingDepth);
    this.historyDepth = Math.max(0, incomingDepth);

    for (let i = 0; i < stepsRequested; i += 1) {
      const target = this.peekTopEntry();
      if (!target) {
        this.historyDepth = 0;
        this.notify();
        return;
      }

      const guard = target.guardCheck?.();
      if (guard?.blocked) {
        this.openSafetyConfirmation(target, guard, true);
        return;
      }

      this.executeBackOnEntry(target, true);
    }

    // Reconcile if historyDepth diverged
    this.historyDepth = Math.min(this.historyDepth, this.totalLogicalDepth);
    this.notify();
  }

  private handleKeyDown(event: KeyboardEventLike): void {
    if (event.key !== 'Escape' || event.defaultPrevented || event.repeat) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    // If safety confirmation is visible, Escape triggers safe "Stay" (never discards data!)
    if (this.pendingConfirmation) {
      event.preventDefault?.();
      this.pendingConfirmation.onStay();
      return;
    }

    // Escape dismisses ONLY active overlays / dialogs / drawers / popovers / previews / auth substeps,
    // never navigating away from main dashboard tabs or signing out.
    const topOverlay = this.getTopOverlay();
    if (topOverlay && topOverlay.dismissOnEscape !== false) {
      event.preventDefault?.();
      event.stopPropagation?.();
      const guard = topOverlay.guardCheck?.();
      if (guard?.blocked) {
        this.openSafetyConfirmation(topOverlay, guard, false);
        return;
      }
      this.requestBack(topOverlay.id);
      return;
    }

    const topRoute = this.routes[this.routes.length - 1];
    if (topRoute && topRoute.dismissOnEscape === true) {
      event.preventDefault?.();
      event.stopPropagation?.();
      const guard = topRoute.guardCheck?.();
      if (guard?.blocked) {
        this.openSafetyConfirmation(topRoute, guard, false);
        return;
      }
      this.requestBack(topRoute.id);
    }
  }
}
