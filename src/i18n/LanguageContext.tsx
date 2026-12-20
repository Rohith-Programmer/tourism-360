import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Globe } from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TRANSLATIONS,
  Translations,
} from './translations';

const STORAGE_KEY = 'tourism360_preferred_language';
const TRANSLATION_CACHE_KEY = 'tourism360_ai_translation_cache_v1';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: Translations;
  translateJson: <T>(cacheKey: string, payload: T) => Promise<T>;
  isTranslating: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as SupportedLanguage | null;
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

function readTranslationCache(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(TRANSLATION_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeTranslationCache(cache: Record<string, unknown>) {
  try {
    const keys = Object.keys(cache);
    // Keep cache bounded to latest 30 items
    if (keys.length > 30) {
      keys.slice(0, keys.length - 30).forEach((k) => delete cache[k]);
    }
    localStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota errors
  }
}

export const LanguageProvider: React.FC<{
  children: React.ReactNode;
  onLanguagePersist?: (lang: SupportedLanguage) => void;
}> = ({ children, onLanguagePersist }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(loadInitialLanguage);
  const [isTranslating, setIsTranslating] = useState(false);

  const setLanguage = useCallback(
    (lang: SupportedLanguage) => {
      setLanguageState(lang);
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = lang;
      onLanguagePersist?.(lang);
    },
    [onLanguagePersist]
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const translateJson = useCallback(
    async <T,>(cacheKey: string, payload: T): Promise<T> => {
      if (language === 'en') return payload;
      const fullKey = `${language}:${cacheKey}`;
      const cache = readTranslationCache();
      if (cache[fullKey]) {
        return cache[fullKey] as T;
      }

      setIsTranslating(true);
      try {
        const res = await fetch('/api/ai/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetLanguage: language,
            payload,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.translated) {
          return payload;
        }
        cache[fullKey] = data.translated;
        writeTranslationCache(cache);
        return data.translated as T;
      } catch {
        return payload;
      } finally {
        setIsTranslating(false);
      }
    },
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: TRANSLATIONS[language],
      translateJson,
      isTranslating,
    }),
    [language, setLanguage, translateJson, isTranslating]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}

export const LanguageSelector: React.FC<{
  variant?: 'light' | 'dark';
  compact?: boolean;
}> = ({ variant = 'light', compact = false }) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors shrink-0 ${
        variant === 'dark'
          ? 'bg-white/15 border-white/30 text-white backdrop-blur-sm hover:bg-white/25'
          : 'bg-emerald-50/70 border-emerald-200 text-emerald-950 hover:bg-emerald-100/70'
      }`}
    >
      <Globe className={`w-3.5 h-3.5 shrink-0 ${variant === 'dark' ? 'text-orange-300' : 'text-emerald-700'}`} />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
        aria-label="Select website language"
        className={`bg-transparent focus:outline-none cursor-pointer font-semibold ${
          variant === 'dark' ? 'text-white' : 'text-emerald-950'
        } ${compact ? 'max-w-[78px]' : 'max-w-[110px]'}`}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="text-slate-900 bg-white">
            {compact ? `${lang.shortLabel} · ${lang.nativeName}` : lang.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
};
