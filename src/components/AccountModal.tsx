/**
 * M2 Intelligence AI - Phase 22: Public Access & Account Identity Modal
 * Command: M2-PUBLIC-ACCESS-001
 * 
 * Free Public-Use AI Architecture:
 * - Free Public Access (No mandatory login, no mandatory registration)
 * - Continue as Guest (Immediate AI access, temporary session, no password)
 * - Continue with Email (Passwordless OTP / Verification, links conversation history)
 * - Zero password fields
 * - Free access policy across all tiers
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Sparkles,
  Cloud,
  CloudOff,
  ShieldCheck,
  ArrowRight,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  BookmarkCheck,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { AccountManager, type UserProfile } from '../core/auth/AccountManager.js';
import { AuthClient, type AuthClientState } from '../core/auth/AuthClient.js';
import { CloudSyncManager, type SyncStateInfo } from '../core/sync/CloudSyncManager.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'overview' | 'email' | 'guest';
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'overview',
}) => {
  const accountManager = AccountManager.getInstance();
  const authClient = AuthClient.getInstance();
  const cloudSync = CloudSyncManager.getInstance();

  const [profile, setProfile] = useState<UserProfile>(accountManager.getProfile());
  const [authState, setAuthState] = useState<AuthClientState>(() => authClient.getState());
  const [syncState, setSyncState] = useState<SyncStateInfo>(() => cloudSync.getSyncState());
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const [isUpdatingSavedLogins, setIsUpdatingSavedLogins] = useState(false);
  const [activeTab, setActiveTab] = useState<'guest' | 'email'>(
    initialMode === 'email' ? 'email' : 'guest'
  );
  const [emailInput, setEmailInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showChangePasswordBox, setShowChangePasswordBox] = useState(false);
  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [confirmPwdInput, setConfirmPwdInput] = useState('');
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    const unsub = accountManager.subscribe(setProfile);
    const unsubAuth = authClient.subscribe(setAuthState);
    const unsubSync = cloudSync.subscribe(setSyncState);
    return () => {
      unsub();
      unsubAuth();
      unsubSync();
    };
  }, [accountManager, authClient, cloudSync]);

  useEffect(() => {
    if (initialMode === 'email') {
      setActiveTab('email');
    } else {
      setActiveTab('guest');
    }
    setOtpSent(false);
    setOtpInput('');
    setStatusMessage(null);
    setErrorMessage(null);
    if (isOpen) {
      void authClient.refreshSavedLogins();
    }
  }, [authClient, initialMode, isOpen]);

  useHistoryOverlay({
    id: 'modal:account',
    isOpen,
    tier: 'modal',
    label: 'Account & Access Settings',
    onClose,
    guardCheck: () => {
      if (isSubmitting || isUpdatingPassword) {
        return {
          blocked: true,
          kind: 'transaction',
          title: 'Account Update In Progress',
          message: 'Please wait for the account update to finish before closing.',
          allowConfirmLeave: false,
        };
      }
      if (
        (showChangePasswordBox && (currentPwdInput || newPwdInput || confirmPwdInput)) ||
        (otpSent && otpInput.trim().length > 0)
      ) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard Unsaved Changes?',
          message: 'You have unsaved entries in your account form. Discard and close?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard & Close',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useHistoryOverlay({
    id: 'popover:account_password_box',
    isOpen: isOpen && showChangePasswordBox,
    tier: 'popover',
    label: 'Change Password Form',
    onClose: () => {
      setShowChangePasswordBox(false);
      setCurrentPwdInput('');
      setNewPwdInput('');
      setConfirmPwdInput('');
    },
    guardCheck: () => {
      if (isUpdatingPassword) {
        return {
          blocked: true,
          kind: 'transaction',
          title: 'Updating Password',
          message: 'Please wait for password update to complete.',
          allowConfirmLeave: false,
        };
      }
      if (currentPwdInput || newPwdInput || confirmPwdInput) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard Password Draft?',
          message: 'Discard entered password fields and collapse this form?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  const handleRequestClose = () => {
    BackNavigationManager.getInstance().requestBack('modal:account');
  };

  if (!isOpen) return null;

  const handleContinueAsGuest = () => {
    accountManager.continueAsGuest();
    setStatusMessage('Active session set to Public Guest. Immediate free AI Core access enabled.');
    setErrorMessage(null);
    setTimeout(() => {
      setStatusMessage(null);
      BackNavigationManager.getInstance().dismissSafely('modal:account');
    }, 1200);
  };

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const result = accountManager.requestEmailOtp(emailInput);
    if (!result.success) {
      setErrorMessage(result.message);
      return;
    }

    setOtpSent(true);
    setStatusMessage(`${result.message} (Verification Code: ${result.testCode})`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await accountManager.verifyEmailOtp(emailInput, otpInput);
      if (!res.success) {
        setErrorMessage(res.error || 'Verification failed.');
        return;
      }
      setOtpInput('');
      setOtpSent(false);
      setStatusMessage(`Verified successfully! Session associated with ${emailInput}.`);
      setTimeout(() => {
        setStatusMessage(null);
        BackNavigationManager.getInstance().dismissSafely('modal:account');
      }, 1500);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      await accountManager.signInWithGoogle();
      setStatusMessage('Connected with Google. Free Cloud Sync active.');
      setTimeout(() => {
        setStatusMessage(null);
        BackNavigationManager.getInstance().dismissSafely('modal:account');
      }, 1200);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogoutToGuest = () => {
    onClose();
    void AuthClient.getInstance().logout();
  };

  const handleForceSync = async () => {
    setIsSyncingNow(true);
    setErrorMessage(null);
    try {
      const res = await cloudSync.forceSyncNow();
      if (res.success) {
        setStatusMessage(res.message);
      } else {
        setErrorMessage(res.message);
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Sync failed');
    } finally {
      setIsSyncingNow(false);
    }
  };

  const handleOptionalPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!currentPwdInput) {
      setErrorMessage('Please enter your current password.');
      return;
    }
    if (newPwdInput.length < 4) {
      setErrorMessage('New password must be at least 4 characters.');
      return;
    }
    if (newPwdInput !== confirmPwdInput) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await AuthClient.getInstance().changePassword(
        newPwdInput,
        confirmPwdInput,
        currentPwdInput
      );
      if (!res.success) {
        setErrorMessage(res.error || 'Could not update password.');
        return;
      }
      setCurrentPwdInput('');
      setNewPwdInput('');
      setConfirmPwdInput('');
      setShowChangePasswordBox(false);
      setStatusMessage('Password updated successfully.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSaveCurrentLoginInfo = async () => {
    setIsUpdatingSavedLogins(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await authClient.saveCurrentLoginInfo();
      if (res.success) {
        setStatusMessage(res.message || 'Login info saved on this device.');
      } else {
        setErrorMessage(res.error || 'Could not save current login info.');
      }
    } finally {
      setIsUpdatingSavedLogins(false);
    }
  };

  const handleToggleKeepSavingPreference = async () => {
    setIsUpdatingSavedLogins(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const next = !authState.keepSavingLoginInfo;
      const res = await authClient.updateKeepSavingPreference(next);
      if (res.success) {
        setStatusMessage(res.message || (next ? 'Keep saving login info enabled.' : 'Auto-saving paused.'));
      } else {
        setErrorMessage(res.error || 'Could not update saved login preference.');
      }
    } finally {
      setIsUpdatingSavedLogins(false);
    }
  };

  const handleRemoveSavedProfile = async (userId: string) => {
    setIsUpdatingSavedLogins(true);
    setErrorMessage(null);
    try {
      const res = await authClient.removeSavedLogin(userId);
      if (res.success) {
        setStatusMessage(res.message || 'Saved login removed.');
      } else {
        setErrorMessage(res.error || 'Could not remove saved login.');
      }
    } finally {
      setIsUpdatingSavedLogins(false);
    }
  };

  const handleClearAllSavedProfiles = async () => {
    setIsUpdatingSavedLogins(true);
    setErrorMessage(null);
    try {
      const res = await authClient.clearAllSavedLogins();
      if (res.success) {
        setStatusMessage(res.message || 'All saved logins cleared from this device.');
      } else {
        setErrorMessage(res.error || 'Could not clear saved logins.');
      }
    } finally {
      setIsUpdatingSavedLogins(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/70 backdrop-blur-sm overflow-y-auto"
    >
      <div className="m2-skin-modal bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-stone-900 dark:text-stone-100">
        {/* Header */}
        <div className="m2-skin-modal-bar px-5 py-4 border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="m2-auth-badge w-8 h-8 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-bold text-xs shadow-xs">
              M2
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="account-modal-title" className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Public AI Access
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-semibold">
                  FREE
                </span>
              </div>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">M2 Intelligence AI • No Password Required</p>
            </div>
          </div>
          <button
            onClick={handleRequestClose}
            aria-label="Close Public Access Dialog"
            className="p-1.5 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 rounded-lg hover:bg-stone-400/40 dark:hover:bg-[#1f1f1f] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current Identity Banner */}
        <div className="m2-skin-panel p-4 bg-stone-300/50 dark:bg-[#181818] border-b border-stone-300 dark:border-stone-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-stone-900 dark:bg-stone-100 flex items-center justify-center font-bold text-xs text-white dark:text-stone-900 shrink-0">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 truncate">
              <span className="font-semibold text-stone-900 dark:text-stone-100 block truncate">
                {profile.name}
              </span>
              <span className="text-[11px] text-stone-600 dark:text-stone-400 font-mono truncate block">
                {profile.provider === 'guest' ? 'Temporary Public Session' : profile.email || 'Verified User'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogoutToGuest}
            className="px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-900 text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer"
            title="Sign out of M2 Intelligence AI"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Multi-Device Cloud Sync Card */}
        {profile.email && (
          <div className="m2-skin-card mx-5 mt-4 p-3.5 bg-stone-300/60 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700/80 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-stone-900 dark:text-stone-100">
                <Cloud className={`w-4 h-4 text-emerald-700 dark:text-emerald-400 ${isSyncingNow || syncState.status === 'syncing' ? 'animate-bounce' : ''}`} />
                <span>Automatic Multi-Device Sync</span>
              </div>
              <button
                type="button"
                onClick={handleForceSync}
                disabled={isSyncingNow || syncState.status === 'syncing'}
                className="m2-skin-primary-btn px-2.5 py-1 bg-stone-900 hover:bg-stone-800 dark:bg-[#262626] dark:hover:bg-[#323232] disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 shadow-2xs"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncingNow || syncState.status === 'syncing' ? 'animate-spin' : ''}`} />
                <span>{isSyncingNow || syncState.status === 'syncing' ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            </div>
            <p className="text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">
              Duk lokacin da ka sake shiga (login) a wata sabuwar na&apos;ura ko computer da wannan email din (<strong className="font-mono text-stone-900 dark:text-stone-100">{profile.email}</strong>), duk tarihin hirarka (chat history) zai fito kai tsaye ba tare da wata asara ba.
            </p>
            <div className="pt-1 flex items-center justify-between text-[10px] text-stone-600 dark:text-stone-400 font-mono border-t border-stone-400/50 dark:border-stone-700/60">
              <span>{syncState.totalConversationsSynced} chats synced in cloud</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                {syncState.status === 'syncing' ? 'Syncing updates...' : 'Auto-sync active'}
              </span>
            </div>
          </div>
        )}

        {/* Saved Logins & Keep Saving Controls */}
        <div
          id="account-saved-logins-card"
          className="m2-skin-card mx-5 mt-4 p-3.5 bg-stone-300/60 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700/80 rounded-xl space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-stone-900 dark:text-stone-100">
              <BookmarkCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Saved Logins &amp; Auto-Save</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                authState.keepSavingLoginInfo
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-stone-400/25 text-stone-600 dark:text-stone-400'
              }`}
            >
              {authState.keepSavingLoginInfo ? 'Auto-Save ON' : 'Paused'}
            </span>
          </div>

          <button
            id="account-keep-saving-toggle-btn"
            type="button"
            onClick={() => void handleToggleKeepSavingPreference()}
            disabled={isUpdatingSavedLogins}
            className="w-full py-2 px-3 rounded-lg bg-stone-200/80 dark:bg-[#121212] hover:bg-stone-200 dark:hover:bg-[#1c1c1c] border border-stone-400/50 dark:border-stone-700 flex items-center justify-between transition cursor-pointer disabled:opacity-60"
          >
            <span className="font-medium text-stone-800 dark:text-stone-200">
              Keep saving login info automatically
            </span>
            {authState.keepSavingLoginInfo ? (
              <ToggleRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <ToggleLeft className="w-5 h-5 text-stone-500 shrink-0" />
            )}
          </button>

          {authState.authenticated && (
            <button
              id="account-save-current-login-btn"
              type="button"
              onClick={() => void handleSaveCurrentLoginInfo()}
              disabled={isUpdatingSavedLogins}
              className="m2-skin-primary-btn w-full py-2 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-900 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>
                {authState.isCurrentLoginSaved
                  ? 'Saved on This Device — Refresh Login Info'
                  : 'Save Current Login Info Now'}
              </span>
            </button>
          )}

          {authState.savedLogins.length > 0 ? (
            <div className="space-y-1.5 pt-1 border-t border-stone-400/40 dark:border-stone-700/60">
              <div className="flex items-center justify-between text-[10px] text-stone-600 dark:text-stone-400">
                <span>{authState.savedLogins.length} saved account(s) on this device</span>
                <button
                  id="account-clear-saved-logins-btn"
                  type="button"
                  onClick={() => void handleClearAllSavedProfiles()}
                  disabled={isUpdatingSavedLogins}
                  className="text-rose-600 dark:text-rose-400 hover:underline font-medium cursor-pointer disabled:opacity-50"
                >
                  Clear All
                </button>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                {authState.savedLogins.map((entry) => (
                  <div
                    key={entry.userId}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-stone-200/75 dark:bg-[#121212] border border-stone-400/40 dark:border-stone-800"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[11px] text-stone-900 dark:text-stone-100 truncate">
                        {entry.displayName}
                      </p>
                      <p className="text-[10px] text-stone-600 dark:text-stone-400 truncate">
                        @{entry.username} • {entry.loginCount}x • {entry.deviceName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveSavedProfile(entry.userId)}
                      disabled={isUpdatingSavedLogins}
                      aria-label={`Remove saved login ${entry.username}`}
                      title="Remove saved login"
                      className="p-1 rounded text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              No saved logins stored on this device yet. Tap Save Current Login Info above to enable 1-tap sign-in.
            </p>
          )}
        </div>

        {/* Status / Error Toasts */}
        {statusMessage && (
          <div className="mx-5 mt-4 p-3 bg-emerald-500/15 dark:bg-emerald-950/40 border border-emerald-600/40 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span className="leading-relaxed">{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="mx-5 mt-4 p-3 bg-rose-500/15 dark:bg-rose-950/40 border border-rose-500/40 dark:border-rose-900 text-rose-900 dark:text-rose-200 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
            <X className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Access Mode Selector: Guest vs Email */}
        <div className="p-5 space-y-4">
          <div className="m2-auth-tabs grid grid-cols-2 p-1 bg-stone-300/75 dark:bg-[#111111] border border-stone-400/50 dark:border-stone-800 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('guest')}
              className={`py-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'guest'
                  ? 'm2-skin-tab-active bg-stone-200 dark:bg-[#1f1f1f] text-stone-900 dark:text-stone-100 shadow-xs border border-stone-400/50 dark:border-stone-700'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Continue as Guest</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('email')}
              className={`py-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'email'
                  ? 'm2-skin-tab-active bg-stone-200 dark:bg-[#1f1f1f] text-stone-900 dark:text-stone-100 shadow-xs border border-stone-400/50 dark:border-stone-700'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Continue with Email</span>
            </button>
          </div>

          {/* TAB A: CONTINUE AS GUEST */}
          {activeTab === 'guest' && (
            <div className="space-y-4 pt-1">
              <div className="m2-skin-card p-4 rounded-xl border border-stone-400/60 dark:border-stone-800 bg-stone-300/55 dark:bg-[#181818] space-y-2">
                <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-semibold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Free Public Guest Session</span>
                </div>
                <ul className="text-xs text-stone-700 dark:text-stone-400 space-y-1.5">
                  <li>• No registration or password required</li>
                  <li>• Immediate full access to M2 Intelligence AI Core</li>
                  <li>• Conversations saved locally on your current device</li>
                  <li>• Fair-usage rate limits applied automatically (30 req/min)</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={handleContinueAsGuest}
                className="m2-skin-primary-btn w-full py-2.5 px-4 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-900 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                <span>Continue as Guest</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TAB B: CONTINUE WITH EMAIL (PASSWORDLESS OTP) */}
          {activeTab === 'email' && (
            <div className="space-y-4 pt-1">
              {!otpSent ? (
                <form onSubmit={handleRequestOtp} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-stone-700 dark:text-stone-300">
                      Enter your Email (Optional Identity)
                    </label>
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="you@domain.com"
                      className="m2-skin-input w-full px-3 py-2 bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-stone-700 dark:focus:ring-stone-400"
                    />
                    <p className="text-[10px] text-stone-600 dark:text-stone-400">
                      We use passwordless verification codes. No password required.
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="m2-skin-primary-btn w-full py-2.5 px-4 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-900 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                  >
                    <span>Send 6-Digit Code</span>
                    <KeyRound className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-700 dark:text-stone-300 font-medium">
                      Code sent to <strong className="font-mono">{emailInput}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="text-[11px] text-stone-600 dark:text-stone-400 hover:text-stone-900 underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-stone-700 dark:text-stone-300">
                      6-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      autoFocus
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 123456"
                      className="w-full px-3 py-2 text-center font-mono tracking-widest text-base bg-stone-300/65 dark:bg-[#181818] border border-stone-400/70 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-700 dark:focus:ring-stone-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || otpInput.length < 6}
                    className="w-full py-2.5 px-4 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white disabled:opacity-50 text-white dark:text-stone-900 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                  >
                    <span>{isSubmitting ? 'Verifying...' : 'Verify & Continue'}</span>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}

              {/* Optional Google Alternative */}
              <div className="pt-2 border-t border-stone-300 dark:border-stone-800">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full py-2 px-3 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700 rounded-xl text-xs font-medium text-stone-800 dark:text-stone-200 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Or connect with Google</span>
                </button>
              </div>
            </div>
          )}

          {/* Optional Password Change (Account Settings) */}
          <div className="pt-3 border-t border-stone-300 dark:border-stone-800 space-y-2.5">
            <button
              type="button"
              id="account-toggle-password-change-btn"
              onClick={() => {
                setShowChangePasswordBox((prev) => !prev);
                setErrorMessage(null);
              }}
              className="w-full py-2 px-3 rounded-xl bg-stone-300/65 hover:bg-stone-300 dark:bg-[#181818] dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-200 flex items-center justify-between transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Lock className="w-3.5 h-3.5" />
                <span>Change Password (Optional)</span>
              </span>
              <span className="text-[11px] text-stone-500">
                {showChangePasswordBox ? 'Hide' : 'Update'}
              </span>
            </button>

            {showChangePasswordBox && (
              <form onSubmit={handleOptionalPasswordChange} className="space-y-2.5 p-3 rounded-xl bg-stone-300/45 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-stone-700 dark:text-stone-300">
                    Minimum 4 characters
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPwdFields((v) => !v)}
                    className="text-[11px] text-stone-600 dark:text-stone-400 hover:text-stone-900 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showPwdFields ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showPwdFields ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                <input
                  id="account-current-password-input"
                  type={showPwdFields ? 'text' : 'password'}
                  value={currentPwdInput}
                  onChange={(e) => setCurrentPwdInput(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3 py-2 rounded-lg bg-white/85 dark:bg-[#121212] border border-stone-400/60 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100"
                />
                <input
                  id="account-new-password-input"
                  type={showPwdFields ? 'text' : 'password'}
                  value={newPwdInput}
                  onChange={(e) => setNewPwdInput(e.target.value)}
                  placeholder="New password (min 4 chars)"
                  className="w-full px-3 py-2 rounded-lg bg-white/85 dark:bg-[#121212] border border-stone-400/60 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100"
                />
                <input
                  id="account-confirm-password-input"
                  type={showPwdFields ? 'text' : 'password'}
                  value={confirmPwdInput}
                  onChange={(e) => setConfirmPwdInput(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3 py-2 rounded-lg bg-white/85 dark:bg-[#121212] border border-stone-400/60 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100"
                />
                <button
                  id="account-save-password-btn"
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="m2-skin-primary-btn w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-900 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingPassword ? 'Saving...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
