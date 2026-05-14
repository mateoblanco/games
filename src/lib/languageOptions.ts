import { routing } from "@/i18n/routing";

type SupportedLocale = (typeof routing.locales)[number];

const languageLabelsByLocale: Record<SupportedLocale, Record<SupportedLocale, string>> = {
  en: {
    en: "English",
    es: "Spanish",
  },
  es: {
    en: "Inglés",
    es: "Español",
  },
};

export const getLanguageOptions = (locale: string) => {
  const normalizedLocale = routing.locales.includes(locale as SupportedLocale)
    ? (locale as SupportedLocale)
    : routing.defaultLocale;
  const languageLabels = languageLabelsByLocale[normalizedLocale];

  return routing.locales.map((optionLocale) => ({
    label: languageLabels[optionLocale] ?? optionLocale.toUpperCase(),
    value: optionLocale,
  }));
};

export const getLanguageLabel = (locale: string, language: string) =>
  getLanguageOptions(locale).find((option) => option.value === language)?.label ?? language.toUpperCase();
