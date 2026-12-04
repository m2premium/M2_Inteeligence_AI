/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * React hooks connecting M2 Intelligence AI components to BackNavigationManager.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackNavigationManager,
  type BackManagerSnapshot,
  type NavGuardResult,
  type NavTier,
  type PendingBackConfirmation,
} from './BackNavigationManager.js';

export interface UseHistoryOverlayOptions {
  id: string;
  isOpen: boolean;
  tier: NavTier;
  label: string;
  onClose: () => void;
  guardCheck?: () => NavGuardResult | null;
  dismissOnEscape?: boolean;
}

/**
 * Registers an overlay/modal/drawer/popover/subpanel with BackNavigationManager while `isOpen` is true.
 * Uses latest refs for callbacks and guards to prevent re-pushing history entries on re-renders.
 */
export function useHistoryOverlay({
  id,
  isOpen,
  tier,
  label,
  onClose,
  guardCheck,
  dismissOnEscape = true,
}: UseHistoryOverlayOptions): void {
  const onCloseRef = useRef(onClose);
  const guardRef = useRef(guardCheck);
  onCloseRef.current = onClose;
  guardRef.current = guardCheck;

  useEffect(() => {
    const manager = BackNavigationManager.getInstance();
    if (!isOpen) {
      manager.unregisterOverlay(id);
      return;
    }

    manager.registerOverlay({
      id,
      tier,
      label,
      dismissOnEscape,
      onBack: () => onCloseRef.current(),
      guardCheck: () => (guardRef.current ? guardRef.current() : null),
    });

    return () => {
      manager.unregisterOverlay(id);
    };
  }, [id, isOpen, tier, label, dismissOnEscape]);
}

/**
 * Sub-tab state hook that:
 * 1. Persists selected sub-tab in BackNavigationManager screenState across module switches.
 * 2. Pushes step-by-step history entries for Back & Forward navigation between sub-tabs.
 * 3. Supports dirty/transaction guards cleanly.
 */
export function useModuleSubTab<T extends string>(
  moduleId: string,
  defaultTab: T,
  stateKey = 'subTab'
): [T, (nextTab: T) => void] {
  const manager = BackNavigationManager.getInstance();
  const [tab, setTabState] = useState<T>(() =>
    manager.getScreenState<T>(moduleId, stateKey, defaultTab)
  );
  const tabRef = useRef<T>(tab);
  tabRef.current = tab;

  useEffect(() => {
    const currentPersisted = manager.getScreenState<T>(moduleId, stateKey, defaultTab);
    if (currentPersisted !== tabRef.current) {
      setTabState(currentPersisted);
    }
    return manager.subscribeScreenState<T>(moduleId, stateKey, (nextVal) => {
      setTabState(nextVal);
    });
  }, [manager, moduleId, stateKey, defaultTab]);

  const setTab = useCallback(
    (nextTab: T) => {
      const prevTab = tabRef.current;
      if (prevTab === nextTab) return;

      manager.setScreenState(moduleId, stateKey, nextTab);
      setTabState(nextTab);

      manager.pushRoute({
        id: `tab:${moduleId}:${stateKey}:${nextTab}`,
        tier: 'tab',
        label: `${moduleId} · ${nextTab}`,
        onBack: () => {
          manager.setScreenState(moduleId, stateKey, prevTab);
        },
        onForward: () => {
          manager.setScreenState(moduleId, stateKey, nextTab);
        },
      });
    },
    [manager, moduleId, stateKey]
  );

  return [tab, setTab];
}

/**
 * Persisted state hook (for search queries, filters, pagination) preserved across Back navigation.
 */
export function usePreservedScreenState<T>(
  screenId: string,
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const manager = BackNavigationManager.getInstance();
  const [state, setState] = useState<T>(() =>
    manager.getScreenState<T>(screenId, key, initialValue)
  );
  const stateRef = useRef<T>(state);
  stateRef.current = state;

  useEffect(() => {
    return manager.subscribeScreenState<T>(screenId, key, (nextVal) => {
      setState(nextVal);
    });
  }, [manager, screenId, key]);

  const setPersisted = useCallback(
    (value: T | ((prev: T) => T)) => {
      const nextVal =
        typeof value === 'function' ? (value as (prev: T) => T)(stateRef.current) : value;
      manager.setScreenState(screenId, key, nextVal);
      setState(nextVal);
    },
    [manager, screenId, key]
  );

  return [state, setPersisted];
}

/**
 * Subscribes a React component to BackNavigationManager state & confirmation prompts.
 */
export function useBackNavigationState(): {
  snapshot: BackManagerSnapshot;
  pendingConfirmation: PendingBackConfirmation | null;
  requestBack: (specificId?: string) => boolean;
  requestForward: () => boolean;
} {
  const manager = BackNavigationManager.getInstance();
  const [snapshot, setSnapshot] = useState<BackManagerSnapshot>(() => manager.getSnapshot());

  useEffect(() => {
    return manager.subscribe(setSnapshot);
  }, [manager]);

  return {
    snapshot,
    pendingConfirmation: snapshot.pendingConfirmation,
    requestBack: (specificId?: string) => manager.requestBack(specificId),
    requestForward: () => manager.requestForward(),
  };
}
