import React, { type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component {
  // @ts-expect-error Custom component typing
  public override props: Props;
  // @ts-expect-error Custom component typing
  public override state: State;
  // @ts-expect-error Custom component typing
  public override setState: (state: Partial<State>) => void;

  constructor(props: Props) {
    super(props as unknown as Record<string, unknown>);
    this.props = props;
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    const msg = error?.message || String(error);
    if (
      msg.includes('MetaMask') ||
      msg.includes('metamask') ||
      msg.includes("Failed to execute 'measure' on 'Performance'") ||
      msg.includes('Data cannot be cloned') ||
      msg.includes('DataCloneError')
    ) {
      return { hasError: false, error: null };
    }
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error) {
    const msg = error?.message || String(error);
    if (
      msg.includes('MetaMask') ||
      msg.includes('metamask') ||
      msg.includes("Failed to execute 'measure' on 'Performance'") ||
      msg.includes('Data cannot be cloned') ||
      msg.includes('DataCloneError')
    ) {
      return;
    }
    console.error('ErrorBoundary caught error:', error);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleResetSkin = () => {
    try {
      window.localStorage?.removeItem('m2_global_theme_v1');
      window.localStorage?.removeItem('m2_custom_surface_colors_v1');
      window.localStorage?.removeItem('m2_theme_readability_v1');
    } catch {
      // Ignore storage access failures during recovery
    }
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="m2-auth-loading min-h-screen w-full flex items-center justify-center bg-stone-200 dark:bg-[#111111] p-4 text-stone-900 dark:text-stone-100">
          <div className="m2-skin-modal max-w-md w-full bg-stone-300/60 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-6 shadow-lg text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold">Something went wrong</h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                {this.state.error?.message || 'An unexpected error occurred in the workspace.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="m2-skin-primary-btn px-4 py-2 text-xs font-semibold rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white transition cursor-pointer flex items-center space-x-1.5 shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reload Workspace</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetSkin}
                className="m2-skin-card px-4 py-2 text-xs font-semibold rounded-xl bg-stone-200 dark:bg-[#1d1d1d] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 hover:opacity-90 transition cursor-pointer"
              >
                Reset Skin &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
