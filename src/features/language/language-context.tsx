import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { translate, type AppLanguage, type TranslationKey } from '@/constants/i18n';
import { readValue, writeValue } from '@/database';

const LANGUAGE_KEY = 'app_language';

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: async () => undefined,
  t: (key, params) => translate('en', key, params),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    let active = true;
    // Device-level preference: the language toggle is also available before
    // sign-in, so it must not depend on the authenticated cache scope.
    readValue<AppLanguage>(LANGUAGE_KEY, false)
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
      await writeValue(LANGUAGE_KEY, lang, false);
    } catch {
      // Keep in-memory language active even if persistence fails.
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
