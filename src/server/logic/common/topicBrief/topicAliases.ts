const TOPIC_ALIAS_BY_KEY: Record<string, string> = {
  "general knowledge": "General Knowledge",
  "cultura general": "Cultura general",
};

export const collapseTopicWhitespace = (value: string): string =>
  value.trim().replace(/\s+/g, " ");

export const normalizeTopicAlias = (value: string): string => {
  const normalizedValue = collapseTopicWhitespace(value);
  if (!normalizedValue) {
    return "";
  }

  return TOPIC_ALIAS_BY_KEY[normalizedValue.toLocaleLowerCase("en-US")] ?? normalizedValue;
};
