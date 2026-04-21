const MARKDOWN_MEDIA_TYPE = "text/markdown";
const INTERNAL_MARKDOWN_ROUTE = "/agent-markdown";
const INTERNAL_MARKDOWN_BYPASS_PARAM = "__agent_markdown";

type HtmlToMarkdownOptions = {
  html: string;
  sourceUrl: string;
  status?: number;
};

type MediaPreference = {
  mediaType: string;
  quality: number;
};

const BLOCK_TAG_BREAKS = [
  "address",
  "article",
  "aside",
  "blockquote",
  "details",
  "div",
  "dl",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "header",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "section",
  "table",
  "tr",
  "ul",
];

const decodeHtmlEntities = (value: string) =>
  value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");

const stripTags = (value: string) => value.replace(/<[^>]+>/g, " ");

const normalizeWhitespace = (value: string) =>
  value
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

const getHtmlAttribute = (tag: string, attribute: string) => {
  const pattern = new RegExp(`${attribute}=(["'])(.*?)\\1`, "i");
  return pattern.exec(tag)?.[2] ?? "";
};

const resolveUrl = (candidate: string, baseUrl: string) => {
  if (!candidate) {
    return "";
  }

  try {
    return new URL(candidate, baseUrl).toString();
  } catch {
    return candidate;
  }
};

const cleanInlineHtml = (value: string, baseUrl: string) => {
  let nextValue = value;

  nextValue = nextValue.replace(/<br\s*\/?>/gi, "\n");

  nextValue = nextValue.replace(/<img\b[^>]*>/gi, (imageTag) => {
    const alt = decodeHtmlEntities(getHtmlAttribute(imageTag, "alt")).trim();
    const src = resolveUrl(getHtmlAttribute(imageTag, "src"), baseUrl);

    if (!src) {
      return "";
    }

    return alt ? `![${alt}](${src})` : `![](${src})`;
  });

  nextValue = nextValue.replace(/<a\b[^>]*href=(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi, (_, _quote, href: string, inner: string) => {
    const text = normalizeWhitespace(decodeHtmlEntities(stripTags(inner)));
    const resolvedHref = resolveUrl(href, baseUrl);

    if (!text) {
      return resolvedHref;
    }

    if (!resolvedHref) {
      return text;
    }

    return `[${text}](${resolvedHref})`;
  });

  nextValue = nextValue.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, inlineCode: string) => {
    const text = normalizeWhitespace(decodeHtmlEntities(stripTags(inlineCode)));
    return text ? `\`${text}\`` : "";
  });

  return normalizeWhitespace(decodeHtmlEntities(stripTags(nextValue)));
};

const extractDocumentTitle = (html: string) =>
  normalizeWhitespace(decodeHtmlEntities(stripTags(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "")));

const extractMetaDescription = (html: string) => {
  const descriptionTag = html.match(
    /<meta\b[^>]*name=(["'])description\1[^>]*content=(["'])(.*?)\2[^>]*>/i
  );

  return normalizeWhitespace(decodeHtmlEntities(descriptionTag?.[3] ?? ""));
};

const extractDocumentLanguage = (html: string) =>
  html.match(/<html\b[^>]*lang=(["'])(.*?)\1/i)?.[2] ?? "";

const extractBodyHtml = (html: string) => html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html;

const extractMainHtml = (html: string) => html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";

const toMarkdownBody = (html: string, baseUrl: string) => {
  let nextValue = html;

  nextValue = nextValue
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<pre\b[^>]*>\s*(?:<code\b[^>]*>)?([\s\S]*?)(?:<\/code>)?\s*<\/pre>/gi, (_, code: string) => {
      const text = decodeHtmlEntities(stripTags(code)).trim();
      return text ? `\n\n\`\`\`\n${text}\n\`\`\`\n\n` : "\n\n";
    });

  nextValue = nextValue.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level: string, inner: string) => {
    const heading = cleanInlineHtml(inner, baseUrl);
    return heading ? `\n\n${"#".repeat(Number(level))} ${heading}\n\n` : "\n\n";
  });

  nextValue = nextValue.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner: string) => {
    const item = cleanInlineHtml(inner, baseUrl);
    return item ? `\n- ${item}` : "";
  });

  nextValue = nextValue.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner: string) => {
    const quote = cleanInlineHtml(inner, baseUrl)
      .split("\n")
      .map((line) => (line ? `> ${line}` : ">"))
      .join("\n");

    return quote ? `\n\n${quote}\n\n` : "\n\n";
  });

  nextValue = nextValue.replace(/<hr\s*\/?>/gi, "\n\n---\n\n");
  nextValue = nextValue.replace(/<br\s*\/?>/gi, "\n");

  for (const tag of BLOCK_TAG_BREAKS) {
    nextValue = nextValue.replace(new RegExp(`</?${tag}\\b[^>]*>`, "gi"), "\n\n");
  }

  nextValue = cleanInlineHtml(nextValue, baseUrl);

  return normalizeWhitespace(nextValue);
};

const parseAcceptHeader = (acceptHeader: string | null) => {
  if (!acceptHeader) {
    return [];
  }

  return acceptHeader
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map<MediaPreference>((item) => {
      const [mediaType, ...parameters] = item.split(";").map((part) => part.trim());
      const qualityParameter = parameters.find((part) => part.startsWith("q="));
      const quality = qualityParameter ? Number(qualityParameter.slice(2)) : 1;

      return {
        mediaType: mediaType.toLowerCase(),
        quality: Number.isFinite(quality) ? quality : 1,
      };
    });
};

const getBestQuality = (preferences: MediaPreference[], matcher: (mediaType: string) => boolean) =>
  preferences.reduce((bestQuality, preference) => {
    if (!matcher(preference.mediaType)) {
      return bestQuality;
    }

    return Math.max(bestQuality, preference.quality);
  }, 0);

const isMarkdownMediaType = (mediaType: string) =>
  mediaType === MARKDOWN_MEDIA_TYPE || mediaType === "text/*";

const isHtmlMediaType = (mediaType: string) =>
  mediaType === "text/html" || mediaType === "application/xhtml+xml";

const toYamlString = (value: string) => JSON.stringify(value);

export const appendVaryValue = (currentValue: string | null, nextValue: string) => {
  const values = new Set(
    (currentValue ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => item.toLowerCase())
  );

  values.add(nextValue.toLowerCase());

  return Array.from(values).join(", ");
};

export const shouldServeMarkdown = (acceptHeader: string | null) => {
  const preferences = parseAcceptHeader(acceptHeader);

  const markdownQuality = getBestQuality(preferences, isMarkdownMediaType);
  const htmlQuality = getBestQuality(preferences, isHtmlMediaType);

  return markdownQuality > 0 && markdownQuality >= htmlQuality;
};

export const estimateMarkdownTokens = (markdown: string) =>
  Math.max(1, Math.ceil(markdown.length / 4));

export const getMarkdownRewritePath = () => INTERNAL_MARKDOWN_ROUTE;

export const getMarkdownBypassParam = () => INTERNAL_MARKDOWN_BYPASS_PARAM;

export const buildMarkdownDocument = ({ html, sourceUrl, status = 200 }: HtmlToMarkdownOptions) => {
  const title = extractDocumentTitle(html);
  const description = extractMetaDescription(html);
  const language = extractDocumentLanguage(html);
  const bodyHtml = extractMainHtml(html) || extractBodyHtml(html);
  const markdownBody = toMarkdownBody(bodyHtml, sourceUrl);
  const frontmatterLines = [
    "---",
    `url: ${toYamlString(sourceUrl)}`,
    `http_status: ${status}`,
  ];

  if (title) {
    frontmatterLines.push(`title: ${toYamlString(title)}`);
  }

  if (description) {
    frontmatterLines.push(`description: ${toYamlString(description)}`);
  }

  if (language) {
    frontmatterLines.push(`language: ${toYamlString(language)}`);
  }

  frontmatterLines.push("---");

  return `${frontmatterLines.join("\n")}\n\n${markdownBody}\n`;
};
