/**
 * Verification Suite: Universal M2 System Back Navigation Upgrade
 * Validates step-by-step Back/Forward history, overlay priority ordering,
 * Escape key rules, unsaved form guards, transaction safety locks,
 * scroll/screen-state preservation, duplicate-loop prevention, and logout reset.
 */

import assert from 'node:assert/strict';
import {
  BackNavigationManager,
  MemoryHistoryAdapter,
  NAV_TIER_PRIORITY,
} from '../core/navigation/BackNavigationManager.js';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function runTest(name: string, fn: () => void): void {
  try {
    fn();
    results.push({ name, passed: true });
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    results.push({ name, passed: false, error: message });
    console.error(`  [FAIL] ${name}: ${message}`);
  }
}

function runUniversalBackNavigationSuite(): void {
  console.log('Running Universal M2 System Back Navigation Verification Suite...');

  runTest('1. Step-by-step nested route & overlay unwind without skipping to root', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    let currentModule = 'chat';
    let currentTab = 'discovery';
    let subviewOpen = false;
    let previewOpen = false;
    let popoverOpen = false;
    let modalOpen = false;

    const events: string[] = [];

    // Push Module 1
    currentModule = 'api_engine';
    mgr.pushRoute({
      id: 'module:api_engine',
      tier: 'module',
      label: 'API Studio',
      onBack: () => {
        currentModule = 'chat';
        events.push('back:module:api_engine->chat');
      },
      onForward: () => {
        currentModule = 'api_engine';
        events.push('fwd:chat->module:api_engine');
      },
    });

    // Push Subtab inside Module 1
    currentTab = 'console';
    mgr.pushRoute({
      id: 'tab:api_engine:subTab:console',
      tier: 'tab',
      label: 'API Console',
      onBack: () => {
        currentTab = 'discovery';
        events.push('back:tab:console->discovery');
      },
      onForward: () => {
        currentTab = 'console';
        events.push('fwd:discovery->tab:console');
      },
    });

    // Push Module 2
    currentModule = 'memory';
    mgr.pushRoute({
      id: 'module:memory',
      tier: 'module',
      label: 'Memory Studio',
      onBack: () => {
        currentModule = 'api_engine';
        events.push('back:module:memory->api_engine');
      },
      onForward: () => {
        currentModule = 'memory';
        events.push('fwd:api_engine->module:memory');
      },
    });

    // Push Nested Subview inside Module 2
    subviewOpen = true;
    mgr.pushRoute({
      id: 'subview:memory_detail',
      tier: 'subview',
      label: 'Memory Item Detail',
      onBack: () => {
        subviewOpen = false;
        events.push('back:subview:memory_detail');
      },
      onForward: () => {
        subviewOpen = true;
        events.push('fwd:subview:memory_detail');
      },
    });

    // Open Preview -> Popover -> Modal
    previewOpen = true;
    mgr.registerOverlay({
      id: 'preview:visualization',
      tier: 'preview',
      label: 'Visualization Preview',
      onBack: () => {
        previewOpen = false;
        events.push('back:preview');
      },
    });

    popoverOpen = true;
    mgr.registerOverlay({
      id: 'popover:actions',
      tier: 'popover',
      label: 'Quick Actions',
      onBack: () => {
        popoverOpen = false;
        events.push('back:popover');
      },
    });

    modalOpen = true;
    mgr.registerOverlay({
      id: 'modal:confirm_edit',
      tier: 'modal',
      label: 'Edit Item Modal',
      onBack: () => {
        modalOpen = false;
        events.push('back:modal');
      },
    });

    assert.equal(mgr.getSnapshot().historyDepth, 7);

    // Step 1: Modal
    adapter.back();
    assert.equal(modalOpen, false);
    assert.equal(popoverOpen, true);
    assert.equal(currentModule, 'memory');

    // Step 2: Popover
    adapter.back();
    assert.equal(popoverOpen, false);
    assert.equal(previewOpen, true);

    // Step 3: Preview
    adapter.back();
    assert.equal(previewOpen, false);
    assert.equal(subviewOpen, true);

    // Step 4: Subview
    adapter.back();
    assert.equal(subviewOpen, false);
    assert.equal(currentModule, 'memory');

    // Step 5: Module Memory -> API Studio
    adapter.back();
    assert.equal(currentModule, 'api_engine');
    assert.equal(currentTab, 'console');

    // Forward restore check from API Studio back to Memory
    adapter.forward();
    assert.equal(currentModule, 'memory');
    adapter.back();
    assert.equal(currentModule, 'api_engine');

    // Step 6: API Console tab -> Discovery tab
    adapter.back();
    assert.equal(currentTab, 'discovery');
    assert.equal(currentModule, 'api_engine');

    // Step 7: API Studio -> Chat root
    adapter.back();
    assert.equal(currentModule, 'chat');
    assert.equal(mgr.getSnapshot().canGoBack, false);
    assert.equal(mgr.getSnapshot().historyDepth, 0);

    // At root, extra requestBack returns false without error
    assert.equal(mgr.requestBack(), false);
    assert.deepEqual(events.slice(0, 7), [
      'back:modal',
      'back:popover',
      'back:preview',
      'back:subview:memory_detail',
      'back:module:memory->api_engine',
      'fwd:api_engine->module:memory',
      'back:module:memory->api_engine',
    ]);
    mgr.destroy();
  });

  runTest('2. Strict overlay priority ordering (modal > popover > preview > drawer_panel > drawer) & tie-break', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    assert.ok(NAV_TIER_PRIORITY.modal > NAV_TIER_PRIORITY.popover);
    assert.ok(NAV_TIER_PRIORITY.popover > NAV_TIER_PRIORITY.preview);
    assert.ok(NAV_TIER_PRIORITY.preview > NAV_TIER_PRIORITY.drawer_panel);
    assert.ok(NAV_TIER_PRIORITY.drawer_panel > NAV_TIER_PRIORITY.drawer);
    assert.ok(NAV_TIER_PRIORITY.drawer > NAV_TIER_PRIORITY.subview);
    assert.ok(NAV_TIER_PRIORITY.subview > NAV_TIER_PRIORITY.auth_step);
    assert.ok(NAV_TIER_PRIORITY.auth_step > NAV_TIER_PRIORITY.tab);
    assert.ok(NAV_TIER_PRIORITY.tab > NAV_TIER_PRIORITY.module);

    const closedOrder: string[] = [];

    // Deliberately register out of priority order
    mgr.registerOverlay({ id: 'modal_1', tier: 'modal', label: 'M1', onBack: () => closedOrder.push('modal_1') });
    mgr.registerOverlay({ id: 'drawer_1', tier: 'drawer', label: 'D1', onBack: () => closedOrder.push('drawer_1') });
    mgr.registerOverlay({ id: 'popover_a', tier: 'popover', label: 'Pa', onBack: () => closedOrder.push('popover_a') });
    mgr.registerOverlay({ id: 'drawer_panel_1', tier: 'drawer_panel', label: 'DP1', onBack: () => closedOrder.push('drawer_panel_1') });
    mgr.registerOverlay({ id: 'popover_b', tier: 'popover', label: 'Pb', onBack: () => closedOrder.push('popover_b') });
    mgr.registerOverlay({ id: 'preview_1', tier: 'preview', label: 'Pv1', onBack: () => closedOrder.push('preview_1') });

    while (mgr.getSnapshot().overlays.length > 0) {
      assert.equal(mgr.requestBack(), true);
    }

    assert.deepEqual(closedOrder, [
      'modal_1',
      'popover_b', // newer seq wins within same tier
      'popover_a',
      'preview_1',
      'drawer_panel_1',
      'drawer_1',
    ]);
    mgr.destroy();
  });

  runTest('3. Desktop Escape closes overlays & auth_step only, stops at module/root, and protects pending confirm', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    let activeModule = 'settings_module';
    let drawerOpen = true;
    let modalOpen = true;
    let dirtyDraft = true;

    mgr.pushRoute({
      id: 'module:support',
      tier: 'module',
      label: 'Support Module',
      onBack: () => {
        activeModule = 'chat';
      },
    });

    mgr.registerOverlay({
      id: 'drawer:nav',
      tier: 'drawer',
      label: 'Nav Drawer',
      onBack: () => {
        drawerOpen = false;
      },
    });

    mgr.registerOverlay({
      id: 'modal:dirty_form',
      tier: 'modal',
      label: 'Dirty Modal',
      onBack: () => {
        modalOpen = false;
      },
      guardCheck: () =>
        dirtyDraft
          ? {
              blocked: true,
              kind: 'unsaved',
              title: 'Discard changes?',
              message: 'Unsaved form draft detected.',
              allowConfirmLeave: true,
            }
          : null,
    });

    // Escape 1: hits dirty modal -> opens confirmation dialog instead of closing modal
    adapter.dispatchEscape();
    assert.equal(modalOpen, true);
    assert.ok(mgr.getSnapshot().pendingConfirmation);

    // Escape 2 while confirmation is open -> triggers safe Stay (never discards!)
    adapter.dispatchEscape();
    assert.equal(modalOpen, true);
    assert.equal(mgr.getSnapshot().pendingConfirmation, null);

    // Clear dirty flag -> Escape 3 closes modal, Escape 4 closes drawer, Escape 5 stays on module!
    dirtyDraft = false;
    adapter.dispatchEscape();
    assert.equal(modalOpen, false);
    assert.equal(drawerOpen, true);

    adapter.dispatchEscape();
    assert.equal(drawerOpen, false);
    assert.equal(activeModule, 'settings_module');

    // Escape should NOT kick user off normal dashboard/module views
    adapter.dispatchEscape();
    assert.equal(activeModule, 'settings_module');
    assert.equal(mgr.getSnapshot().routes.length, 1);
    mgr.destroy();
  });

  runTest('4. Unsaved form protection on native popstate/back holds history depth & respects Stay vs Discard', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    let panelOpen = true;
    let formText = 'Unfinished report notes';

    mgr.registerOverlay({
      id: 'drawer_panel:settings',
      tier: 'drawer_panel',
      label: 'Settings',
      onBack: () => {
        panelOpen = false;
      },
      guardCheck: () =>
        formText.trim().length > 0
          ? {
              blocked: true,
              kind: 'unsaved',
              title: 'Discard Draft?',
              message: 'Settings draft has unsaved changes.',
              allowConfirmLeave: true,
            }
          : null,
    });

    assert.equal(mgr.getSnapshot().historyDepth, 1);

    // User presses hardware back / browser back
    adapter.back();
    assert.equal(panelOpen, true);
    assert.equal(formText, 'Unfinished report notes');
    assert.equal(mgr.getSnapshot().historyDepth, 1);
    const confirm = mgr.getSnapshot().pendingConfirmation;
    assert.ok(confirm);
    assert.equal(confirm.kind, 'unsaved');
    assert.equal(confirm.allowConfirmLeave, true);

    // Choose Stay
    confirm.onStay();
    assert.equal(panelOpen, true);
    assert.equal(mgr.getSnapshot().pendingConfirmation, null);

    // Hardware back again -> choose Discard
    adapter.back();
    const confirm2 = mgr.getSnapshot().pendingConfirmation;
    assert.ok(confirm2?.onConfirmLeave);
    confirm2.onConfirmLeave();
    assert.equal(panelOpen, false);
    assert.equal(mgr.getSnapshot().historyDepth, 0);
    assert.equal(mgr.getSnapshot().overlays.length, 0);
    mgr.destroy();
  });

  runTest('5. Transaction / critical operation lock blocks silent cancellation until finished', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    let modalOpen = true;
    let txInFlight = true;

    mgr.registerOverlay({
      id: 'modal:deploy_tx',
      tier: 'modal',
      label: 'Deployment Execution',
      onBack: () => {
        modalOpen = false;
      },
      guardCheck: () =>
        txInFlight
          ? {
              blocked: true,
              kind: 'transaction',
              title: 'Operation In Progress',
              message: 'Please wait until deployment finishes.',
              allowConfirmLeave: false,
            }
          : null,
    });

    // Attempt native back & UI back during critical operation
    adapter.back();
    const lockPrompt = mgr.getSnapshot().pendingConfirmation;
    assert.ok(lockPrompt);
    assert.equal(lockPrompt.kind, 'transaction');
    assert.equal(lockPrompt.allowConfirmLeave, false);
    assert.equal(lockPrompt.onConfirmLeave, undefined);
    assert.equal(modalOpen, true);

    lockPrompt.onStay();
    assert.equal(modalOpen, true);

    // Complete operation and retry back
    txInFlight = false;
    adapter.back();
    assert.equal(modalOpen, false);
    assert.equal(mgr.getSnapshot().historyDepth, 0);
    mgr.destroy();
  });

  runTest('6. Preserved ScreenState subscriptions and clamped scroll restoration', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    const received: unknown[] = [];
    const unsub = mgr.subscribeScreenState<string>('memory', 'statusFilter', (v) => received.push(v));

    mgr.setScreenState('memory', 'statusFilter', 'verified_only');
    mgr.setScreenState('memory', 'searchQuery', 'architecture');
    mgr.saveScroll('module:memory', 420);
    mgr.saveScroll('module:chat', -35);

    assert.equal(mgr.getScreenState('memory', 'statusFilter', 'all'), 'verified_only');
    assert.equal(mgr.getScreenState('memory', 'searchQuery', ''), 'architecture');
    assert.equal(mgr.getScreenState('memory', 'missingKey', 'fallback'), 'fallback');
    assert.equal(mgr.getScroll('module:memory'), 420);
    assert.equal(mgr.getScroll('module:chat'), 0);
    assert.equal(mgr.getScroll('module:unknown'), 0);
    assert.deepEqual(received, ['verified_only']);

    unsub();
    mgr.setScreenState('memory', 'statusFilter', 'all');
    assert.deepEqual(received, ['verified_only']);
    mgr.destroy();
  });

  runTest('7. Duplicate route & navigation loop prevention + visible vs native Back parity', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    mgr.pushRoute({ id: 'module:a', tier: 'module', label: 'A', onBack: () => {} });
    // Consecutive duplicate should NOT push new depth
    mgr.pushRoute({ id: 'module:a', tier: 'module', label: 'A updated', onBack: () => {} });
    assert.equal(mgr.getSnapshot().routes.length, 1);
    assert.equal(mgr.getSnapshot().historyDepth, 1);

    mgr.pushRoute({ id: 'module:b', tier: 'module', label: 'B', onBack: () => {} });
    // Re-entering A should hoist without duplicating [A, B, A]
    mgr.pushRoute({ id: 'module:a', tier: 'module', label: 'A', onBack: () => {} });
    assert.deepEqual(
      mgr.getSnapshot().routes.map((r) => r.id),
      ['module:b', 'module:a']
    );
    assert.equal(mgr.getSnapshot().historyDepth, 2);

    // Same parity check for overlay deduplication
    mgr.registerOverlay({ id: 'drawer:nav', tier: 'drawer', label: 'Nav 1', onBack: () => {} });
    mgr.registerOverlay({ id: 'drawer:nav', tier: 'drawer', label: 'Nav 2', onBack: () => {} });
    assert.equal(mgr.getSnapshot().overlays.length, 1);
    assert.equal(mgr.getSnapshot().historyDepth, 3);

    // Visible Back button triggers exact same manager unwind as device Back
    assert.equal(mgr.requestBack(), true);
    assert.equal(mgr.getSnapshot().overlays.length, 0);
    assert.equal(mgr.getSnapshot().historyDepth, 2);

    assert.equal(mgr.requestBack(), true);
    assert.deepEqual(
      mgr.getSnapshot().routes.map((r) => r.id),
      ['module:b']
    );
    assert.equal(mgr.getSnapshot().historyDepth, 1);

    assert.equal(mgr.requestBack(), true);
    assert.equal(mgr.getSnapshot().routes.length, 0);
    assert.equal(mgr.getSnapshot().historyDepth, 0);
    mgr.destroy();
  });

  runTest('8. resetAll() clears full stack cleanly on sign-out / auth gate return', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    mgr.pushRoute({ id: 'module:tool', tier: 'module', label: 'Tool', onBack: () => {} });
    mgr.registerOverlay({ id: 'modal:x', tier: 'modal', label: 'X', onBack: () => {} });
    assert.equal(mgr.getSnapshot().historyDepth, 2);

    mgr.resetAll();
    const snap = mgr.getSnapshot();
    assert.equal(snap.overlays.length, 0);
    assert.equal(snap.routes.length, 0);
    assert.equal(snap.forwardDepth, 0);
    assert.equal(snap.historyDepth, 0);
    assert.equal(snap.canGoBack, false);
    assert.equal(snap.pendingConfirmation, null);
    mgr.destroy();
  });

  runTest('9. Root double-back-to-exit guard shows hint on first Back & allows exit on second', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    let hints = 0;
    const disable = mgr.enableRootExitGuard(() => {
      hints += 1;
    });

    // First Back at root shows hint and stays inside app
    adapter.back();
    assert.equal(hints, 1);
    assert.equal(mgr.getSnapshot().historyDepth, 0);

    // Second Back within 2.2s exits naturally without firing hint again
    adapter.back();
    assert.equal(hints, 1);

    disable();
    mgr.destroy();
  });

  runTest('10. Closing modal via X still lets the next real phone Back gesture unwind cleanly', () => {
    const adapter = new MemoryHistoryAdapter();
    const mgr = BackNavigationManager.createTestInstance(adapter);
    mgr.setImmediateSync(true);

    let drawerClosed = false;
    mgr.registerOverlay({
      id: 'drawer:nav',
      tier: 'drawer',
      label: 'Nav Drawer',
      onBack: () => {
        drawerClosed = true;
      },
    });
    mgr.registerOverlay({
      id: 'modal:hotel_online_hub',
      tier: 'modal',
      label: 'Hotel Hub',
      onBack: () => {},
    });
    assert.equal(mgr.getSnapshot().historyDepth, 2);

    // Programmatic close of modal (like tapping X)
    mgr.unregisterOverlay('modal:hotel_online_hub');
    assert.equal(mgr.getSnapshot().historyDepth, 1);

    // Next real phone Back press must close the drawer cleanly
    adapter.back();
    assert.equal(drawerClosed, true);
    assert.equal(mgr.getSnapshot().overlays.length, 0);
    mgr.destroy();
  });

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nUniversal Back Navigation Summary: ${passed} passed, ${failed} failed (total ${results.length})`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

runUniversalBackNavigationSuite();
