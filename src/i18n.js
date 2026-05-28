import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// ПРОВЕРЬТЕ ПУТИ - должно быть правильно
import ruTranslation from "./i18n/locales/ru/translation.js";
import uzTranslation from "./i18n/locales/uz/translation.js";
import enTranslation from "./i18n/locales/en/translation.js";

const resources = {
  ru: { translation: ruTranslation },
  uz: { translation: uzTranslation },
  en: { translation: enTranslation },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "ru",
    supportedLngs: ["ru", "uz", "en"],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
    },
  });

export default i18n;