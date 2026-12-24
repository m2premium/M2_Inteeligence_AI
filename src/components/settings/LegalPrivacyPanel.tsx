/**
 * M2 Intelligence AI — Language, Privacy, Terms & GDPR Account Controls Panel
 * Embedded cleanly inside Settings -> About / Legal & Privacy.
 */
import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Globe,
  Loader2,
  ShieldCheck,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { AuthClient } from '../../core/auth/AuthClient.js';
import { SUPPORTED_LOCALES, useUiLocale } from '../../core/i18n/UiLocale.js';

const PRIVACY_POINTS = [
  'Account records, chat history, and cloud-synced app projects are isolated per authenticated user.',
  'API keys and signing secrets remain strictly server-side and are never returned to browsers.',
  'You can export your account data or permanently delete your account and cloud projects at any time.',
  'AI prompts are transmitted over HTTPS only to fulfill requests you initiate.',
];

const TERMS_POINTS = [
  'You retain ownership of original app projects, code, and content you create.',
  'Review, test, and verify generated code before deploying to production environments.',
  'Abusive traffic, unauthorized access attempts, and malicious payloads are strictly prohibited.',
  'App updates preserve user data and notify you before reloading.',
];

export const LegalPrivacyPanel: React.FC = () => {
  const { locale, t, setLocale } = useUiLocale();
  const [activeDoc, setActiveDoc] = useState<'none' | 'privacy' | 'terms'>('none');
  const [isExporting, setIsExporting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleExportData = async () => {
    setFeedback(null);
    const headers = AuthClient.getInstance().getAuthHeaders();
    if (!headers.Authorization) {
      setFeedback({ kind: 'err', text: 'Sign in first to export your cloud account data.' });
      return;
    }
    setIsExporting(true);
    try {
      const res = await fetch('/api/account/export-data', { headers });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setFeedback({ kind: 'err', text: body.error || `Export failed (HTTP ${res.status})` });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'm2-intelligence-my-data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({ kind: 'ok', text: 'Account data exported successfully.' });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while exporting data.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setFeedback(null);
    if (deleteInput.trim().toUpperCase() !== 'DELETE') {
      setFeedback({ kind: 'err', text: 'Type DELETE exactly to confirm permanent erasure.' });
      return;
    }
    const headers = AuthClient.getInstance().getAuthHeaders();
    if (!headers.Authorization) {
      setFeedback({ kind: 'err', text: 'Sign in first to manage account deletion.' });
      return;
    }
    setIsDeleting(true);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ confirmText: 'DELETE' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setFeedback({ kind: 'err', text: data.error || `Deletion failed (HTTP ${res.status})` });
        return;
      }
      setFeedback({ kind: 'ok', text: 'Account deleted. Clearing local session...' });
      setShowDeleteConfirm(false);
      setDeleteInput('');
      await AuthClient.getInstance().logout();
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while deleting account.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white/75 dark:bg-[#1a2230] p-4">
      <div className="flex items-center gap-2">
        <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-900 dark:text-white">
          {t.legalTitle}
        </h3>
      </div>

      {/* Multi-Language Switcher (EN / HA / FR / AR with RTL) */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-300 block">
          {t.languageLabel}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {SUPPORTED_LOCALES.map((loc) => (
            <button
              key={loc.code}
              type="button"
              id={`btn-ui-locale-${loc.code}`}
              onClick={() => setLocale(loc.code)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                locale === loc.code
                  ? 'bg-stone-950 text-white border-stone-950 dark:bg-white dark:text-stone-950 dark:border-white'
                  : 'bg-white dark:bg-[#131b28] border-[#bfd0e6] dark:border-[#2d3d55] text-stone-800 dark:text-stone-200 hover:border-sky-400'
              }`}
            >
              {loc.nativeLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Legal Documents */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          id="btn-toggle-privacy-policy"
          onClick={() => setActiveDoc((cur) => (cur === 'privacy' ? 'none' : 'privacy'))}
          className="px-3 py-1.5 rounded-xl border border-[#bfd0e6] dark:border-[#2d3d55] bg-white dark:bg-[#131b28] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t.privacyPolicy}</span>
        </button>
        <button
          type="button"
          id="btn-toggle-terms"
          onClick={() => setActiveDoc((cur) => (cur === 'terms' ? 'none' : 'terms'))}
          className="px-3 py-1.5 rounded-xl border border-[#bfd0e6] dark:border-[#2d3d55] bg-white dark:bg-[#131b28] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-sky-600" />
          <span>{t.termsOfService}</span>
        </button>
      </div>

      {activeDoc !== 'none' && (
        <div className="p-3 rounded-xl bg-[#f1f5f9] dark:bg-[#111824] border border-[#d6e1f0] dark:border-[#263449] space-y-1.5 text-[11px] text-stone-700 dark:text-stone-300">
          <div className="font-bold text-stone-950 dark:text-white">
            {activeDoc === 'privacy' ? t.privacyPolicy : t.termsOfService} (v1.0.0)
          </div>
          <ul className="list-disc pl-4 space-y-1">
            {(activeDoc === 'privacy' ? PRIVACY_POINTS : TERMS_POINTS).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* GDPR Data Portability & Erasure */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#d6e1f0] dark:border-[#263449]">
        <button
          type="button"
          id="btn-export-account-data"
          onClick={handleExportData}
          disabled={isExporting}
          className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          <span>{t.exportMyData}</span>
        </button>

        <button
          type="button"
          id="btn-open-delete-account"
          onClick={() => {
            setShowDeleteConfirm((v) => !v);
            setFeedback(null);
          }}
          className="px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t.deleteAccount}</span>
        </button>
      </div>

      {showDeleteConfirm && (
        <div className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/90 dark:bg-rose-950/45 space-y-2 text-xs">
          <div className="flex items-start gap-2 text-rose-900 dark:text-rose-200 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Type DELETE to permanently erase your account and cloud-synced projects.</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
              placeholder="DELETE"
              className="flex-1 px-2.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-[#111824] text-xs font-mono"
            />
            <button
              type="button"
              id="btn-confirm-delete-account"
              disabled={isDeleting || deleteInput.trim().toUpperCase() !== 'DELETE'}
              onClick={handleDeleteAccount}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white font-bold cursor-pointer"
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`p-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 ${
            feedback.kind === 'ok'
              ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
};
