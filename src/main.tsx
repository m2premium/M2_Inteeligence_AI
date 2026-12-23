import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ThemeProvider } from './core/theme/ThemeContext.tsx';
import { installBrowserShield } from './utils/browserShield.ts';
import { RuntimeMonitor } from './core/observability/RuntimeMonitor.ts';
import './index.css';

declare global {
  interface Window {
    __m2AppMounted?: boolean;
  }
}

// Initialize early protection against DataCloneError and third-party extension injection
installBrowserShield();
try {
  RuntimeMonitor.install();
} catch (monitorErr) {
  console.warn('[M2 RuntimeMonitor] Non-fatal init warning:', monitorErr);
}

const rootElement = document.getElementById('root');

if (rootElement) {
  try {
    createRoot(rootElement).render(
      <StrictMode>
        <ErrorBoundary>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </ErrorBoundary>
      </StrictMode>,
    );
    window.__m2AppMounted = true;
  } catch (err) {
    console.error('[M2 Startup] Fatal bootstrap render error:', err);
    window.__m2AppMounted = true;
    rootElement.innerHTML =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,sans-serif;background:#090d16;color:#ffffff;">' +
        '<div style="max-width:420px;width:100%;border-radius:18px;border:1px solid rgba(148,163,184,0.35);padding:24px;text-align:center;">' +
          '<h2 style="font-size:16px;font-weight:700;margin:0 0 8px;">Workspace failed to start</h2>' +
          '<p style="font-size:13px;opacity:0.85;margin:0 0 16px;">Reset your skin settings or reload to restore the app.</p>' +
          '<button onclick="try{localStorage.removeItem(\'m2_global_theme_v1\');localStorage.removeItem(\'m2_custom_surface_colors_v1\');localStorage.removeItem(\'m2_theme_readability_v1\');}catch(e){}window.location.reload();" style="padding:10px 16px;border-radius:12px;border:none;background:#2563eb;color:#ffffff;font-weight:600;font-size:13px;cursor:pointer;">Reset Skin &amp; Reload</button>' +
        '</div>' +
      '</div>';
  }
}
