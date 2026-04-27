import { Language } from "@/server/logic/types";

const COMBINING_MARKS_REGEX = /[\u0300-\u036f]/g;
const ENYE_TOKEN = "__ENYE__";

export const CROSSWORD_GRID_MASK_REGEX = /[A-Za-zÑñ]/g;

export const isSpanishCrosswordLanguage = (value?: string | null): boolean => {
    if (!value) {
        return false;
    }

    if (value === Language.Spanish || value === Language.SpanishLatam) {
        return true;
    }

    return /^es(?:[-_].*)?$/i.test(value);
};

const removeDiacriticsPreservingEnye = (value: string): string => (
    value
        .replace(/Ñ/g, ENYE_TOKEN)
        .normalize("NFD")
        .replace(COMBINING_MARKS_REGEX, "")
        .replace(new RegExp(ENYE_TOKEN, "g"), "Ñ")
);

const removeDiacriticsAscii = (value: string): string => (
    value
        .normalize("NFD")
        .replace(COMBINING_MARKS_REGEX, "")
);

export const normalizeCrosswordAnswer = (
    value: string,
    languageOrLocale?: string | null,
): string => {
    const upper = value.trim().toUpperCase();
    const preserveEnye =
        languageOrLocale == null ? true : isSpanishCrosswordLanguage(languageOrLocale);
    const normalized = preserveEnye
        ? removeDiacriticsPreservingEnye(upper).replace(/[^A-ZÑ]/g, "")
        : removeDiacriticsAscii(upper).replace(/[^A-Z]/g, "");

    return normalized;
};

export const normalizeCrosswordCellInput = (
    value: string,
    languageOrLocale?: string | null,
): string | null => {
    const normalized = normalizeCrosswordAnswer(value, languageOrLocale);
    return normalized.length === 1 ? normalized : null;
};

export const createStarterGameSlug = (topic: string, difficulty: string): string => {
    const normalizedTopic = topic
        .trim()
        .toLowerCase()
        .replace(/ñ/g, "n")
        .normalize("NFD")
        .replace(COMBINING_MARKS_REGEX, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    return [normalizedTopic, difficulty.trim().toLowerCase()]
        .filter(Boolean)
        .join("-");
};
