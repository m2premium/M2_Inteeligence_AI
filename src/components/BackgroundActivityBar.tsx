/**
 * M2 Intelligence AI - Phase 22: Background Activity Indicator & Task Center
 * Floating pill & popover showing non-blocking background operations:
 * - Package builds
 * - Multi-source research
 * - Offline sync
 * - Differential backups
 * - Optimization & system updates
 */

import React, { useState, useEffect } from 'react';
import { Activity, CheckCircle2, RefreshCw, X, Pause, Play, Trash2 } from 'lucide-react';
import {
  BackgroundActivityManager,
  type BackgroundTaskItem,
} from '../core/background/BackgroundActivityManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

export const BackgroundActivityBar: React.FC = () => {
  const manager = BackgroundActivityManager.getInstance();
  const [tasks, setTasks] = useState<BackgroundTaskItem[]>(manager.getAllTasks());
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const unsub = manager.subscribe(setTasks);
    return () => unsub();
  }, [manager]);

  useHistoryOverlay({
    id: 'popover:background_activity',
    isOpen: isOpen && tasks.length > 0,
    tier: 'popover',
    label: 'Background Activity Center',
    onClose: () => setIsOpen(false),
  });

  const active = tasks.filter((t) => t.status === 'running');
  if (tasks.length === 0) return null;

  return (
    <div className="relative">
      {/* Indicator Pill */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="View background activities"
        aria-expanded={isOpen}
        className={`px-2.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition border ${
          active.length > 0
            ? 'bg-emerald-500/15 text-emerald-800 border-emerald-600/30 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
            : 'bg-stone-300/70 text-stone-700 border-stone-400/60 dark:bg-[#181818] dark:text-stone-300 dark:border-stone-700'
        }`}
      >
        {active.length > 0 ? (
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
        ) : (
          <CheckCircle2 className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
        )}
        <span>
          {active.length > 0
            ? `${active.length} Background Task${active.length > 1 ? 's' : ''}`
            : 'Background Idle'}
        </span>
      </button>

      {/* Popover Card */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95">
          <div className="px-4 py-3 border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-stone-700 dark:text-stone-300" />
              <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                Background Activity Center
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => manager.clearCompleted()}
                title="Clear completed tasks"
                className="p-1 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto p-3 space-y-2.5 divide-y divide-stone-300/70 dark:divide-stone-800">
            {tasks.map((task) => (
              <div key={task.id} className="pt-2 first:pt-0 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-900 dark:text-stone-200 truncate pr-2">
                    {task.title}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      task.status === 'running'
                        ? 'bg-emerald-500/20 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : task.status === 'completed'
                        ? 'bg-stone-300 text-stone-700 dark:bg-[#181818] dark:text-stone-400'
                        : 'bg-rose-500/20 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {task.status}
                  </span>
                </div>

                <p className="text-[11px] text-stone-600 dark:text-stone-400">{task.statusMessage}</p>

                {task.status === 'running' && (
                  <div className="w-full bg-stone-300 dark:bg-[#181818] h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${task.progressPercent}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
