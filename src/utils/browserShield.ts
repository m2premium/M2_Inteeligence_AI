/**
 * Browser Shield: Safeguards the application against:
 * 1. Chromium / React User Timing DataCloneError in performance.measure
 * 2. Unhandled rejections from 3rd-party browser extensions (e.g. MetaMask in sandboxed iframes)
 */

export function installBrowserShield(): void {
  if (typeof window === 'undefined') return;

  // 1. Safeguard window.performance.measure against DataCloneError
  if (window.performance && typeof window.performance.measure === 'function') {
    const originalMeasure = window.performance.measure.bind(window.performance);
    window.performance.measure = function (
      measureName: string,
      startOrMeasureOptions?: string | PerformanceMeasureOptions,
      endMark?: string
    ) {
      try {
        return originalMeasure(measureName, startOrMeasureOptions, endMark);
      } catch {
        try {
          if (typeof startOrMeasureOptions === 'object' && startOrMeasureOptions !== null) {
            // Strip out `detail` which triggers the DataCloneError structured clone failure
            const { detail: _discard, ...safeOptions } = startOrMeasureOptions;
            return originalMeasure(measureName, safeOptions);
          }
          return originalMeasure(measureName, startOrMeasureOptions, endMark);
        } catch {
          // Gracefully absorb User Timing non-critical measurement failure
          return undefined as unknown as PerformanceEntry;
        }
      }
    };
  }

  // 2. Safeguard window.performance.mark
  if (window.performance && typeof window.performance.mark === 'function') {
    const originalMark = window.performance.mark.bind(window.performance);
    window.performance.mark = function (
      markName: string,
      markOptions?: PerformanceMarkOptions
    ) {
      try {
        return originalMark(markName, markOptions);
      } catch {
        try {
          if (typeof markOptions === 'object' && markOptions !== null) {
            const { detail: _discard, ...safeOptions } = markOptions;
            return originalMark(markName, safeOptions);
          }
          return originalMark(markName);
        } catch {
          return undefined as unknown as PerformanceEntry;
        }
      }
    };
  }

  // 3. Ignore non-fatal third-party extension errors & Performance clone errors
  const IGNORED_PATTERNS = [
    'Failed to connect to MetaMask',
    'MetaMask',
    'metamask',
    'ethereum',
    "Failed to execute 'measure' on 'Performance'",
    'Data cannot be cloned',
    'DataCloneError',
    'chrome-extension://',
    'moz-extension://',
  ];

  const matchesIgnored = (msg: unknown): boolean => {
    if (!msg) return false;
    const str = typeof msg === 'string' ? msg : (msg as { message?: string }).message || String(msg);
    const lower = str.toLowerCase();
    return IGNORED_PATTERNS.some((p) => lower.includes(p.toLowerCase()));
  };

  window.addEventListener(
    'error',
    (event) => {
      if (matchesIgnored(event.message) || matchesIgnored(event.error)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        return true;
      }
    },
    true
  );

  window.addEventListener(
    'unhandledrejection',
    (event) => {
      if (matchesIgnored(event.reason)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        return true;
      }
    },
    true
  );
}
