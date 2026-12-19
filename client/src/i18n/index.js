import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import hi from './locales/hi.json';
import fr from './locales/fr.json';

// Names are shown in their own language so people can always find theirs.
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'fr', label: 'Français' },
];

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      fr: { translation: fr },
    },
    fallbackLng: 'en',
    supportedLngs: LANGUAGES.map((l) => l.code),
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'mg-lang',
      caches: ['localStorage'],
    },
    react: { useSuspense: false },
  });

function applyLanguage(lng) {
  document.documentElement.lang = (lng || 'en').slice(0, 2);
}

i18n.on('languageChanged', applyLanguage);
applyLanguage(i18n.resolvedLanguage || i18n.language);

export default i18n;
