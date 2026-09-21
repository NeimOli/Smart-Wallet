import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { getTranslator } from '../utils/translations';

const STORAGE_KEY = 'selectedLanguage';
const DEFAULT_LANGUAGE = 'nepali';

/**
 * Shared language hook used by every screen.
 *
 * Returns:
 *   t(key)           — translate a key in the current language
 *   language         — current language code (e.g. 'nepali', 'english')
 *   setLanguage(code) — persist + apply a new language immediately
 */
const useLanguage = () => {
  const [language, setLanguageState] = useState(DEFAULT_LANGUAGE);

  // Load persisted language on mount
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setLanguageState(stored);
      } catch {
        // keep default
      }
    })();
  }, []);

  // Persist + apply a new language
  const setLanguage = useCallback(async (code) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, code);
      setLanguageState(code);
    } catch {
      setLanguageState(code); // still apply in memory even if storage fails
    }
  }, []);

  // Memoised translator — new reference only when language changes
  const t = useCallback(getTranslator(language), [language]);

  return { t, language, setLanguage };
};

export default useLanguage;
