import { containsBannedWord } from "./badWordsChecker";
import { collapseTopicWhitespace, normalizeTopicAlias } from "./topicAliases";

const LETTER_REGEX = /\p{L}/u;
const LETTER_GLOBAL_REGEX = /\p{L}/gu;
const DIGIT_GLOBAL_REGEX = /\p{N}/gu;
const ONLY_SYMBOLS_OR_DIGITS_REGEX = /^[\p{P}\p{S}\p{N}\s]+$/u;
const INVALID_TOPIC_CHAR_REGEX = /[^\p{L}\p{N}\s'&+#.]/u;
const REPEATED_LETTER_REGEX = /(\p{L})\1{2,}/gu;
const ALLOWED_SYMBOL_REGEX = /['&+#.]/g;
const SLUG_SEPARATOR_REGEX = /[-_]+/g;
const MAX_TOPIC_LENGTH = 50;
const MAX_TOPIC_TOKEN_LENGTH = 24;
const MAX_ALLOWED_SYMBOLS = 2;
const TRASH_TOPIC_PHRASES = new Set([
  "stuff",
  "things",
  "random",
  "random things",
  "misc",
  "test",
  "testing",
  "topic",
  "tema",
  "cosas",
  "algo",
  "nada",
  "asdf",
  "asdasd",
  "qwerty",
]);

const toDecodedSlug = (slug: string): string => {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
};

const countMatches = (value: string, pattern: RegExp): number => value.match(pattern)?.length ?? 0;

const sanitizeSlugTopic = (slug: string): string =>
  collapseTopicWhitespace(
    toDecodedSlug(slug)
      .normalize("NFC")
      .replace(SLUG_SEPARATOR_REGEX, " ")
      .replace(REPEATED_LETTER_REGEX, "$1")
  );

const hasRejectedTopicShape = (value: string): boolean => {
  if (!value || value.length > MAX_TOPIC_LENGTH) {
    return true;
  }

  if (!LETTER_REGEX.test(value) || ONLY_SYMBOLS_OR_DIGITS_REGEX.test(value)) {
    return true;
  }

  if (INVALID_TOPIC_CHAR_REGEX.test(value)) {
    return true;
  }

  if (value.split(" ").some((token) => token.length > MAX_TOPIC_TOKEN_LENGTH)) {
    return true;
  }

  const letterCount = countMatches(value, LETTER_GLOBAL_REGEX);
  const digitCount = countMatches(value, DIGIT_GLOBAL_REGEX);
  if (digitCount > letterCount + 2) {
    return true;
  }

  // Topics catalog already includes valid mixed formats like "90s Movies",
  // "Apollo 11", "Formula 1", "K-Pop", and "Pokémon", so we only reject
  // obviously noisy punctuation instead of blocking digits/symbols outright.
  if (countMatches(value, ALLOWED_SYMBOL_REGEX) > MAX_ALLOWED_SYMBOLS) {
    return true;
  }

  return TRASH_TOPIC_PHRASES.has(value.toLocaleLowerCase("en-US"));
};

const toDisplayTopic = (value: string): string => {
  if (/\p{Lu}/u.test(value)) {
    return value;
  }

  return value.replace(/(^|\s)(\p{L})/gu, (match) => match.toLocaleUpperCase());
};

export type TopicRoutePrecheckResult = {
  normalizedTopic: string;
  displayTopic: string;
};

export const precheckTopicRouteSlug = (slug: string): TopicRoutePrecheckResult | null => {
  const collapsedTopic = sanitizeSlugTopic(slug);

  if (hasRejectedTopicShape(collapsedTopic)) {
    return null;
  }

  const normalizedTopic = normalizeTopicAlias(collapsedTopic);
  if (!normalizedTopic || hasRejectedTopicShape(normalizedTopic) || containsBannedWord(normalizedTopic)) {
    return null;
  }

  return {
    normalizedTopic,
    displayTopic: toDisplayTopic(normalizedTopic),
  };
};
