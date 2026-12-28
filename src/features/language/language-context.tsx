import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { translate, type AppLanguage, type TranslationKey } from '@/constants/i18n';
import { readValue, writeValue } from '@/database';

const LANGUAGE_KEY = 'app_language';

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    let active = true;
    readValue<AppLanguage>(LANGUAGE_KEY)
      .then((entry) => {
        if (active && entry?.value && (entry.value === 'en' || entry.value === 'ta')) {
          setLanguageState(entry.value);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback(async (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      await writeValue(LANGUAGE_KEY, lang);
    } catch {
      // Keep in-memory language active even if persistence fails.
    }
  }, []);

  const t = useCallback((key: TranslationKey) => translate(language, key), [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
