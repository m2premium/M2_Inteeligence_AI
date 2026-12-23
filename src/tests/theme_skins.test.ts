/**
 * Verification Suite: App-Wide Cosmic Skins & Startup Render Safety
 * Validates:
 * 1. All 6 GlobalThemeManager presets including solar_amber, electric_cobalt, neon_violet
 * 2. DOM attributes, classes, and --m2-skin-* CSS custom properties synchronized on switch
 * 3. THEME_COLOR_PRESETS alignment with linkedThemeId
 * 4. Defensive SSR / MessageRenderer non-string handling and ErrorBoundary render
 */

import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  GLOBAL_THEMES,
  GlobalThemeManager,
  isDarkGlobalTheme,
  type GlobalThemeId,
} from '../core/theme/GlobalThemeManager.js';
import { THEME_COLOR_PRESETS, ThemeProvider } from '../core/theme/ThemeContext.js';
import { MessageRenderer } from '../components/MessageRenderer.js';
import { ErrorBoundary } from '../components/ErrorBoundary.js';

interface MockClassList {
  set: Set<string>;
  add: (...tokens: string[]) => void;
  remove: (...tokens: string[]) => void;
  contains: (token: string) => boolean;
}

function setupMockDom(): {
  attrs: Map<string, string>;
  vars: Map<string, string>;
  classList: MockClassList;
  storage: Map<string, string>;
} {
  const attrs = new Map<string, string>();
  const vars = new Map<string, string>();
  const classSet = new Set<string>();
  const storage = new Map<string, string>();

  const classList: MockClassList = {
    set: classSet,
    add: (...tokens) => tokens.forEach((t) => classSet.add(t)),
    remove: (...tokens) => tokens.forEach((t) => classSet.delete(t)),
    contains: (token) => classSet.has(token),
  };

  (globalThis as Record<string, unknown>).document = {
    documentElement: {
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      removeAttribute: (k: string) => attrs.delete(k),
      getAttribute: (k: string) => attrs.get(k) ?? null,
      classList,
      style: {
        setProperty: (k: string, v: string) => vars.set(k, v),
      },
    },
  };

  const mockStorage = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
    removeItem: (k: string) => storage.delete(k),
  };

  (globalThis as Record<string, unknown>).localStorage = mockStorage;
  (globalThis as Record<string, unknown>).window = {
    localStorage: mockStorage,
  };

  return { attrs, vars, classList, storage };
}

function runTest(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    console.error(`  [FAIL] ${name}: ${message}`);
    process.exitCode = 1;
  }
}

function runSuite(): void {
  console.log('Running App-Wide Cosmic Skins & Startup Safety Verification Suite...');

  const mock = setupMockDom();

  runTest('1. Only the 4 active themes registered with accurate dark/light polarity', () => {
    const ids = GLOBAL_THEMES.map((t) => t.id);
    assert.deepEqual(ids, [
      'default',
      'solar_amber',
      'electric_cobalt',
      'neon_violet',
    ]);
    assert.equal(isDarkGlobalTheme('solar_amber'), true);
    assert.equal(isDarkGlobalTheme('electric_cobalt'), true);
    assert.equal(isDarkGlobalTheme('neon_violet'), true);
    assert.equal(isDarkGlobalTheme('default'), false);
  });

  runTest('2. GlobalThemeManager syncs classes, attributes, storage, and --m2-skin-* vars and retires black/black_white', () => {
    const mgr = GlobalThemeManager.getInstance();
    const cases: Array<{ id: GlobalThemeId; cls: string | null; active: string; tone: string }> = [
      { id: 'solar_amber', cls: 'theme-solar-amber', active: 'true', tone: 'dark' },
      { id: 'electric_cobalt', cls: 'theme-electric-cobalt', active: 'true', tone: 'dark' },
      { id: 'neon_violet', cls: 'theme-neon-violet', active: 'true', tone: 'dark' },
      { id: 'default', cls: null, active: 'false', tone: 'light' },
    ];

    for (const c of cases) {
      mgr.setTheme(c.id);
      assert.equal(mgr.getTheme(), c.id);
      assert.equal(mock.attrs.get('data-theme'), c.id);
      assert.equal(mock.attrs.get('data-theme-tone'), c.tone);
      assert.equal(mock.attrs.get('data-skin-active'), c.active);
      assert.equal(mock.storage.get('m2_global_theme_v1'), c.id);
      if (c.cls) {
        assert.equal(mock.classList.contains(c.cls), true);
      }
      assert.ok(mock.vars.get('--m2-skin-bg'));
      assert.ok(mock.vars.get('--m2-skin-header-bg'));
      assert.ok(mock.vars.get('--m2-skin-nav-bg'));
      assert.ok(mock.vars.get('--m2-skin-btn-bg'));
    }

    mgr.setTheme('black_white' as GlobalThemeId);
    assert.equal(mgr.getTheme(), 'default');
    mgr.setTheme('black' as GlobalThemeId);
    assert.equal(mgr.getTheme(), 'default');
  });

  runTest('3. Quick surface color presets include cosmic neon themes linked cleanly', () => {
    const solar = THEME_COLOR_PRESETS.find((p) => p.id === 'solar_amber');
    const cobalt = THEME_COLOR_PRESETS.find((p) => p.id === 'electric_cobalt');
    const violet = THEME_COLOR_PRESETS.find((p) => p.id === 'neon_violet');
    const blueAsh = THEME_COLOR_PRESETS.find((p) => p.id === 'm2_blue_ash');

    assert.equal(solar?.linkedThemeId, 'solar_amber');
    assert.equal(cobalt?.linkedThemeId, 'electric_cobalt');
    assert.equal(violet?.linkedThemeId, 'neon_violet');
    assert.equal(blueAsh?.linkedThemeId, 'default');
  });

  runTest('4. MessageRenderer safely renders null/non-string content and Markdown without crashing', () => {
    const htmlNull = renderToString(
      React.createElement(MessageRenderer, {
        content: null as unknown as string,
        isUser: false,
      })
    );
    assert.equal(typeof htmlNull, 'string');

    const htmlMarkdown = renderToString(
      React.createElement(MessageRenderer, {
        content: '# Hello\n\n| A | B |\n|---|---|\n| 1 | 2 |',
        isUser: false,
      })
    );
    assert.match(htmlMarkdown, /m2-prose-table/);
  });

  runTest('5. ThemeProvider + ErrorBoundary render cleanly in SSR', () => {
    const html = renderToString(
      React.createElement(
        ErrorBoundary,
        null,
        React.createElement(
          ThemeProvider,
          null,
          React.createElement('div', { className: 'm2-app-shell' }, 'OK')
        )
      )
    );
    assert.match(html, /m2-app-shell/);
  });
}

runSuite();
