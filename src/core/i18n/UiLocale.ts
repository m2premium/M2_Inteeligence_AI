/**
 * M2 Intelligence AI — Lightweight International UI Localization (i18n)
 * Supports English (en), Hausa (ha), French (fr), and Arabic (ar with automatic RTL).
 * Zero external dependencies; persisted cleanly in localStorage.
 */
import { useEffect, useState } from 'react';

export type UiLocaleCode = 'en' | 'ha' | 'fr' | 'ar';

export interface UiLocaleMeta {
  code: UiLocaleCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LOCALES: ReadonlyArray<UiLocaleMeta> = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'ha', label: 'Hausa', nativeLabel: 'Hausa', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
];

export interface UiMessages {
  newChat: string;
  settings: string;
  installApp: string;
  archived: string;
  languageLabel: string;
  legalTitle: string;
  privacyPolicy: string;
  termsOfService: string;
  exportMyData: string;
  deleteAccount: string;
  backToChat: string;
  devChat: string;
  compileAndPackage: string;
  verifyBuild: string;
  syncCloud: string;
}

const MESSAGES: Record<UiLocaleCode, UiMessages> = {
  en: {
    newChat: 'New Chat',
    settings: 'Settings',
    installApp: 'Install App',
    archived: 'Archived',
    languageLabel: 'Interface Language',
    legalTitle: 'Language, Privacy & Legal',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms of Service',
    exportMyData: 'Export My Data (JSON)',
    deleteAccount: 'Delete Account',
    backToChat: 'Back to Chat',
    devChat: 'Chat',
    compileAndPackage: 'Compile & Package',
    verifyBuild: 'Verify Build',
    syncCloud: 'Cloud Sync',
  },
  ha: {
    newChat: 'Sabuwar Hira',
    settings: 'Saiti',
    installApp: 'Saka App',
    archived: 'Ajiyayyu',
    languageLabel: 'Harshen App',
    legalTitle: 'Harshe, Sirri da Doka',
    privacyPolicy: 'Dokar Sirri',
    termsOfService: 'Sharuɗɗan Amfani',
    exportMyData: 'Sauke Bayanaina (JSON)',
    deleteAccount: 'Goge Asusu',
    backToChat: 'Koma Hira',
    devChat: 'Hira',
    compileAndPackage: 'Compile & Package',
    verifyBuild: 'Duba Build',
    syncCloud: 'Ajiye a Cloud',
  },
  fr: {
    newChat: 'Nouveau chat',
    settings: 'Paramètres',
    installApp: 'Installer',
    archived: 'Archivés',
    languageLabel: 'Langue de l’interface',
    legalTitle: 'Langue, confidentialité et droit',
    privacyPolicy: 'Politique de confidentialité',
    termsOfService: 'Conditions d’utilisation',
    exportMyData: 'Exporter mes données (JSON)',
    deleteAccount: 'Supprimer le compte',
    backToChat: 'Retour au chat',
    devChat: 'Chat',
    compileAndPackage: 'Compiler et empaqueter',
    verifyBuild: 'Vérifier le build',
    syncCloud: 'Synchro cloud',
  },
  ar: {
    newChat: 'محادثة جديدة',
    settings: 'الإعدادات',
    installApp: 'تثبيت التطبيق',
    archived: 'المؤرشفة',
    languageLabel: 'لغة الواجهة',
    legalTitle: 'اللغة والخصوصية والشروط',
    privacyPolicy: 'سياسة الخصوصية',
    termsOfService: 'شروط الاستخدام',
    exportMyData: 'تصدير بياناتي (JSON)',
    deleteAccount: 'حذف الحساب',
    backToChat: 'العودة للمحادثة',
    devChat: 'محادثة',
    compileAndPackage: 'تجميع وتحزيم',
    verifyBuild: 'فحص البناء',
    syncCloud: 'مزامنة سحابية',
  },
};

const STORAGE_KEY = 'm2_ui_locale_v1';
const listeners = new Set<(locale: UiLocaleCode) => void>();

function applyDocumentLocale(code: UiLocaleCode): void {
  if (typeof document === 'undefined') return;
  const meta = SUPPORTED_LOCALES.find((l) => l.code === code) || SUPPORTED_LOCALES[0];
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
}

export function getUiLocale(): UiLocaleCode {
  try {
    const saved = window.localStorage?.getItem(STORAGE_KEY) as UiLocaleCode | null;
    if (saved && saved in MESSAGES) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function setUiLocale(next: UiLocaleCode): void {
  if (!(next in MESSAGES)) return;
  try {
    window.localStorage?.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
  applyDocumentLocale(next);
  for (const listener of listeners) {
    listener(next);
  }
}

export function getUiMessages(locale?: UiLocaleCode): UiMessages {
  return MESSAGES[locale || getUiLocale()] || MESSAGES.en;
}

export function useUiLocale(): {
  locale: UiLocaleCode;
  t: UiMessages;
  setLocale: (next: UiLocaleCode) => void;
} {
  const [locale, setLocal] = useState<UiLocaleCode>(() => getUiLocale());

  useEffect(() => {
    applyDocumentLocale(locale);
    const onChange = (next: UiLocaleCode) => setLocal(next);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, [locale]);

  return {
    locale,
    t: MESSAGES[locale] || MESSAGES.en,
    setLocale: setUiLocale,
  };
}
