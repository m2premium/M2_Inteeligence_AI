import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ThemeProvider } from './core/theme/ThemeContext.tsx';
import { installBrowserShield } from './utils/browserShield.ts';
import './index.css';

// Initialize early protection against DataCloneError and third-party extension injection
installBrowserShield();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
);
