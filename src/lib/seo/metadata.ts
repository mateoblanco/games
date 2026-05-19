import type { Metadata, MetadataRoute } from "next";

import { TOPICS, type Topic } from "@/components/pages/Topics";
import { routing } from "@/i18n/routing";
import {
  collapseTopicWhitespace,
  normalizeTopicAlias,
} from "@/server/logic/common/topicBrief/topicAliases";
import { EnvHelper } from "@/utils/EnvHelper";

type AppLocale = (typeof routing.locales)[number];

type PageSeoCopy = {
  title: string;
  description: string;
  openGraphTitle?: string;
  openGraphDescription?: string;
};

type PageSeoDefinition = {
  path: `/${string}` | "";
  keywords: string[];
  includeInSitemap?: boolean;
  ogImage: {
    url: string;
    alt: string;
    width: number;
    height: number;
  };
  copy: Record<AppLocale, PageSeoCopy>;
  robots?: Metadata["robots"];
};

const DEFAULT_SITE_URL = "http://localhost:3000";

const openGraphLocaleByAppLocale: Record<AppLocale, string> = {
  en: "en_US",
  es: "es_ES",
};

export const siteSeo = {
  siteName: "Pausa Games",
  applicationName: "Pausa Games",
} as const;

type TopicPageKey = "trivia" | "crossword";

// Edit this object when you want to update page-level SEO copy or OG images.
export const pageSeo = {
  home: {
    path: "",
    keywords: [],
    ogImage: {
      url: "/og/home_og.jpg",
      alt: "Pausa - Home",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "Pausa — Play Word Games on Any Topic",
        description: "Play online crossword puzzles, trivia games and daily word challenges. Create custom games, share them and play with your friends.",
      },
      es: {
        title: "Pausa — Crucigramas, Trivia y Juegos Online",
        description: "Jugá crucigramas, trivia y desafíos diarios. Creá juegos personalizados, compartilos y jugá con tus amigos.",
      },
    },
  },
  privacyPolicy: {
    path: "/privacy-policy",
    keywords: [],
    ogImage: {
      url: "/og/home_og.jpg",
      alt: "Pausa - Privacy Policy",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "Pausa - Privacy Policy",
        description: "Learn how Pausa Games collects, uses, and protects your data.",
      },
      es: {
        title: "Pausa - Política de privacidad",
        description: "Conocé cómo Pausa Games recopila, usa y protege tus datos.",
      },
    },
  },
  termsOfUse: {
    path: "/terms-of-use",
    keywords: [],
    ogImage: {
      url: "/og/home_og.jpg",
      alt: "Pausa - Terms of Use",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "Pausa - Terms of Use",
        description: "Review the terms that govern your use of Pausa Games.",
      },
      es: {
        title: "Pausa - Términos de uso",
        description: "Revisá los términos que regulan el uso de Pausa Games.",
      },
    },
  },
  trivia: {
    path: "/trivia",
    keywords: [],
    ogImage: {
      url: "/og/trivia_og.jpg",
      alt: "Pausa - Trivia",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "Pausa - Trivia",
        description: "Play daily trivia or choose a topic and test your knowledge.",
      },
      es: {
        title: "Pausa - Trivia",
        description: "Juega trivia diarias o elige un tema y prueba tu conocimiento.",
      },
    },
  },
  crossword: {
    path: "/crossword",
    keywords: [],
    ogImage: {
      url: "/og/crossword_og.jpg",
      alt: "Pausa - Crossword",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "Pausa - Crossword",
        description: "Solve daily crosswords or create your own themed crossword puzzles.",
      },
      es: {
        title: "Pausa - Crucigrama",
        description: "Resolvé crucigramas diarios o creá tus propios crucigramas temáticos.",
      },
    },
  },
  miniCrossword: {
    path: "/mini-crossword",
    keywords: [],
    ogImage: {
      url: "/og/mini_og.jpg",
      alt: "Pausa - Mini Crossword",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "Pausa - Mini Crossword",
        description: "Solve a new 5×5 mini crossword every day. Quick and fun.",
      },
      es: {
        title: "Pausa - Mini crucigrama",
        description: "Resolvé un nuevo mini crucigrama de 5×5 cada día. Rápido y divertido.",
      },
    },
  },
  triviaTopics: {
    path: "/trivia/topics",
    keywords: [],
    ogImage: {
      url: "/og/trivia_og.jpg",
      alt: "Pausa - Trivia Topics",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "All Trivia Topics | Pausa",
        description: "Browse every trivia topic on Pausa Games. Pick a theme and play a free online trivia quiz.",
      },
      es: {
        title: "Todos los temas de trivia | Pausa",
        description: "Explorá todos los temas de trivia en Pausa Games. Elegí un tema y jugá una trivia online gratis.",
      },
    },
  },
  crosswordTopics: {
    path: "/crossword/topics",
    keywords: [],
    ogImage: {
      url: "/og/crossword_og.jpg",
      alt: "Pausa - Crossword Topics",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "All Crossword Topics | Pausa",
        description: "Browse every crossword topic on Pausa Games. Pick a theme and play a free themed crossword puzzle.",
      },
      es: {
        title: "Todos los temas de crucigrama | Pausa",
        description: "Explorá todos los temas de crucigrama en Pausa Games. Elegí un tema y jugá un crucigrama temático gratis.",
      },
    },
  },
  play: {
    path: "/play",
    keywords: [],
    includeInSitemap: false,
    ogImage: {
      url: "/og/home_og.jpg",
      alt: "Pausa - Home",
      width: 1200,
      height: 630,
    },
    copy: {
      en: {
        title: "Pausa Games - Play",
        description: "Choose a game and start playing.",
      },
      es: {
        title: "Pausa Games - Jugar",
        description: "Elige un juego y empieza a jugar.",
      },
    },
    robots: {
      index: false,
      follow: true,
    },
  },
} satisfies Record<string, PageSeoDefinition>;

const getPageSeoEntries = (): PageSeoDefinition[] =>
  Object.values(pageSeo) as PageSeoDefinition[];

const isAppLocale = (locale: string): locale is AppLocale =>
  routing.locales.includes(locale as AppLocale);

const getSiteUrl = () => {
  const siteUrl = EnvHelper.public.appUrl;

  if (!siteUrl) {
    return DEFAULT_SITE_URL;
  }
 
  return siteUrl;
};

export const getMetadataBase = () => new URL(getSiteUrl());

const getLocalizedPath = (locale: AppLocale, path: PageSeoDefinition["path"]) =>
  path ? `/${locale}${path}` : `/${locale}`;

const getAbsoluteUrl = (path: string) =>
  new URL(path, getMetadataBase()).toString();

const getAlternateLanguageUrls = (
  getPathByLocale: (locale: AppLocale) => string
): Record<AppLocale, string> =>
  Object.fromEntries(
    routing.locales.map((locale) => [locale, getAbsoluteUrl(getPathByLocale(locale))])
  ) as Record<AppLocale, string>;

const normalizeTopicLookupValue = (value: string) =>
  normalizeTopicAlias(collapseTopicWhitespace(value)).toLocaleLowerCase("en-US");

const getTopicNameForLocale = (topic: Topic, locale: AppLocale) => topic[locale];

const getTopicPageConfig = (pageKey: TopicPageKey) =>
  pageKey === "trivia" ? pageSeo.trivia : pageSeo.crossword;

const findCuratedTopic = (topicName: string): Topic | undefined => {
  const normalizedTopicName = normalizeTopicLookupValue(topicName);

  return TOPICS.find((topic) =>
    routing.locales.some(
      (locale) =>
        normalizeTopicLookupValue(getTopicNameForLocale(topic, locale)) === normalizedTopicName
    )
  );
};

export const resolveTopicDisplayName = (locale: string, topicName: string): string => {
  const resolvedLocale = isAppLocale(locale) ? locale : routing.defaultLocale;
  const curatedTopic = findCuratedTopic(topicName);

  return curatedTopic
    ? getTopicNameForLocale(curatedTopic, resolvedLocale)
    : collapseTopicWhitespace(topicName);
};

const buildTopicPageCopy = (
  pageKey: TopicPageKey,
  locale: AppLocale,
  topicName: string
): PageSeoCopy => {
  if (pageKey === "trivia") {
    return locale === "es"
      ? {
          title: `Trivia de ${topicName} | Pausa`,
          description: `Jugá una trivia sobre ${topicName} y poné a prueba tu conocimiento con preguntas temáticas.`,
        }
      : {
          title: `${topicName} Trivia | Pausa`,
          description: `Play a trivia game about ${topicName} and test your knowledge with themed questions.`,
        };
  }

  return locale === "es"
    ? {
        title: `Crucigrama de ${topicName} | Pausa`,
        description: `Resolvé un crucigrama temático sobre ${topicName} con pistas hechas alrededor de este tema.`,
      }
    : {
        title: `${topicName} Crossword | Pausa`,
        description: `Play a themed crossword about ${topicName} and solve clues built around this topic.`,
      };
};

export const buildTopicRouteSegment = (topicName: string): string =>
  encodeURIComponent(collapseTopicWhitespace(topicName).replace(/\s+/g, "-"));

export const getTopicPagePath = (
  locale: AppLocale,
  pageKey: TopicPageKey,
  topicName: string
): string => {
  const pagePath = getTopicPageConfig(pageKey).path;

  return `/${locale}${pagePath}/${buildTopicRouteSegment(topicName)}`;
};

export const getCanonicalPagePaths = () =>
  Array.from(
    new Set(
      getPageSeoEntries()
        .filter(({ includeInSitemap = true }) => includeInSitemap)
        .flatMap(({ path }) =>
          routing.locales.map((locale) => getLocalizedPath(locale, path))
        )
    )
  );

export const getCanonicalPageUrls = () => {
  const metadataBase = getMetadataBase();

  return getCanonicalPagePaths().map((path) => new URL(path, metadataBase).toString());
};

export const getCanonicalPageSitemapEntries = (): MetadataRoute.Sitemap =>
  getPageSeoEntries()
    .filter(({ includeInSitemap = true }) => includeInSitemap)
    .flatMap(({ path }) => {
      const alternateLanguages = getAlternateLanguageUrls((locale) =>
        getLocalizedPath(locale, path)
      );

      return routing.locales.map((locale) => ({
        url: alternateLanguages[locale],
        alternates: {
          languages: alternateLanguages,
        },
      }));
    });

export const getTopicLandingSitemapEntries = (): MetadataRoute.Sitemap => {
  const entriesByUrl = new Map<string, MetadataRoute.Sitemap[number]>();

  for (const topic of TOPICS) {
    for (const pageKey of ["trivia", "crossword"] as const) {
      const alternateLanguages = getAlternateLanguageUrls((locale) =>
        getTopicPagePath(locale, pageKey, getTopicNameForLocale(topic, locale))
      );

      for (const locale of routing.locales) {
        const url = alternateLanguages[locale];

        entriesByUrl.set(url, {
          url,
          alternates: {
            languages: alternateLanguages,
          },
        });
      }
    }
  }

  return Array.from(entriesByUrl.values());
};

export const buildPageMetadata = (
  pageKey: keyof typeof pageSeo,
  locale: string
): Metadata => {
  const resolvedLocale = isAppLocale(locale) ? locale : routing.defaultLocale;
  const pageConfig = pageSeo[pageKey] as PageSeoDefinition;
  const pageCopy = pageConfig.copy[resolvedLocale];
  const localizedPath = getLocalizedPath(resolvedLocale, pageConfig.path);
  const hasOgImage = pageConfig.ogImage.url.trim().length > 0;
  const alternateLanguages = Object.fromEntries(
    routing.locales.map((item) => [item, getLocalizedPath(item, pageConfig.path)])
  );

  return {
    title: pageCopy.title,
    description: pageCopy.description,
    keywords: pageConfig.keywords.length > 0 ? pageConfig.keywords : undefined,
    alternates: {
      canonical: localizedPath,
      languages: {
        ...alternateLanguages,
        "x-default": getLocalizedPath(routing.defaultLocale, pageConfig.path),
      },
    },
    openGraph: {
      type: "website",
      siteName: siteSeo.siteName,
      url: localizedPath,
      title: pageCopy.title,
      description: pageCopy.description,
      locale: openGraphLocaleByAppLocale[resolvedLocale],
      alternateLocale: routing.locales
        .filter((item) => item !== resolvedLocale)
        .map((item) => openGraphLocaleByAppLocale[item]),
      ...(hasOgImage
        ? {
            images: [
              {
                url: pageConfig.ogImage.url,
                alt: pageConfig.ogImage.alt,
                width: pageConfig.ogImage.width,
                height: pageConfig.ogImage.height,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: hasOgImage ? "summary_large_image" : "summary",
      title: pageCopy.title,
      description: pageCopy.description,
      ...(hasOgImage ? { images: [pageConfig.ogImage.url] } : {}),
    },
    robots: pageConfig.robots,
  };
};

export const buildTopicPageMetadata = (
  pageKey: TopicPageKey,
  locale: string,
  topicName: string
): Metadata => {
  const resolvedLocale = isAppLocale(locale) ? locale : routing.defaultLocale;
  const pageConfig = getTopicPageConfig(pageKey);
  const curatedTopic = findCuratedTopic(topicName);
  const canonicalTopicName = resolveTopicDisplayName(resolvedLocale, topicName);
  const pageCopy = buildTopicPageCopy(pageKey, resolvedLocale, canonicalTopicName);
  const canonicalPath = getTopicPagePath(resolvedLocale, pageKey, canonicalTopicName);
  const hasOgImage = pageConfig.ogImage.url.trim().length > 0;
  const alternateLanguages = curatedTopic
    ? Object.fromEntries(
        routing.locales.map((item) => [
          item,
          getTopicPagePath(item, pageKey, getTopicNameForLocale(curatedTopic, item)),
        ])
      )
    : undefined;
  const defaultAlternatePath = curatedTopic
    ? getTopicPagePath(
        routing.defaultLocale,
        pageKey,
        getTopicNameForLocale(curatedTopic, routing.defaultLocale)
      )
    : undefined;

  return {
    title: pageCopy.title,
    description: pageCopy.description,
    alternates: {
      canonical: canonicalPath,
      ...(alternateLanguages && defaultAlternatePath
        ? {
            languages: {
              ...alternateLanguages,
              "x-default": defaultAlternatePath,
            },
          }
        : {}),
    },
    openGraph: {
      type: "website",
      siteName: siteSeo.siteName,
      url: canonicalPath,
      title: pageCopy.title,
      description: pageCopy.description,
      locale: openGraphLocaleByAppLocale[resolvedLocale],
      alternateLocale: routing.locales
        .filter((item) => item !== resolvedLocale)
        .map((item) => openGraphLocaleByAppLocale[item]),
      ...(hasOgImage
        ? {
            images: [
              {
                url: pageConfig.ogImage.url,
                alt: pageConfig.ogImage.alt,
                width: pageConfig.ogImage.width,
                height: pageConfig.ogImage.height,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: hasOgImage ? "summary_large_image" : "summary",
      title: pageCopy.title,
      description: pageCopy.description,
      ...(hasOgImage ? { images: [pageConfig.ogImage.url] } : {}),
    },
  };
};
