/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Non-blocking confirmation modal for unsaved form drafts and in-flight critical
 * or transaction operations intercepted by Back / Escape / History navigation.
 */

import React from 'react';
import { AlertTriangle, ShieldAlert, ArrowLeft, Check } from 'lucide-react';
import { useBackNavigationState } from '../../core/navigation/useBackNavigation.js';

export const BackSafetyDialog: React.FC = () => {
  const { pendingConfirmation } = useBackNavigationState();

  if (!pendingConfirmation) {
    return null;
  }

  const isTransaction = pendingConfirmation.kind === 'transaction';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="m2-back-safety-title"
      aria-describedby="m2-back-safety-desc"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="m2-skin-modal w-full max-w-md rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1a1a1c] text-stone-900 dark:text-stone-100 shadow-2xl overflow-hidden">
        <div className="px-5 pt-5 pb-4 flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isTransaction
                ? 'bg-amber-500/15 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-500/30'
                : 'bg-rose-500/12 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-500/30'
            }`}
          >
            {isTransaction ? (
              <ShieldAlert className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="m2-back-safety-title" className="text-sm font-bold text-stone-950 dark:text-white">
              {pendingConfirmation.title}
            </h3>
            <p
              id="m2-back-safety-desc"
              className="mt-1.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed"
            >
              {pendingConfirmation.message}
            </p>
          </div>
        </div>

        <div className="m2-skin-modal-bar px-5 py-3.5 bg-stone-100 dark:bg-[#131315] border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-2.5">
          {pendingConfirmation.allowConfirmLeave && pendingConfirmation.onConfirmLeave && (
            <button
              type="button"
              id="btn-back-safety-leave"
              onClick={pendingConfirmation.onConfirmLeave}
              className="m2-skin-card px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#222225] hover:bg-stone-100 dark:hover:bg-[#2b2b2f] text-xs font-semibold text-rose-700 dark:text-rose-400 inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{pendingConfirmation.leaveLabel}</span>
            </button>
          )}
          <button
            type="button"
            id="btn-back-safety-stay"
            autoFocus
            onClick={pendingConfirmation.onStay}
            className="m2-skin-primary-btn px-4 py-2 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{pendingConfirmation.stayLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
