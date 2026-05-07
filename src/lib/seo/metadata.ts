import type { Metadata } from "next";

import { routing } from "@/i18n/routing";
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
  ogImage: {
    url: string;
    alt: string;
    width: number;
    height: number;
  };
  copy: Record<AppLocale, PageSeoCopy>;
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
        description: "Play online crossword puzzles, trivia games and daily word challenges. Create custom games and share them with friends.",
      },
      es: {
        title: "Pausa — Crucigramas, Trivia y Juegos Online",
        description: "Jugá crucigramas, trivia y desafíos diarios. Creá juegos personalizados y compartilos con tus amigos.",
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
        title: "Pausa - Crossword",
        description: "Resuelve crucigramas diarios o crea tus propios crucigramas temáticos.",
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
        title: "Pausa - Mini Crossword",
        description: "Resuelve un nuevo crucigrama de 5×5 diario. Rápido y divertido.",
      },
    },
  },
} satisfies Record<string, PageSeoDefinition>;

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

export const getCanonicalPagePaths = () =>
  Array.from(
    new Set(
      Object.values(pageSeo).flatMap(({ path }) =>
        routing.locales.map((locale) => getLocalizedPath(locale, path))
      )
    )
  );

export const getCanonicalPageUrls = () => {
  const metadataBase = getMetadataBase();

  return getCanonicalPagePaths().map((path) => new URL(path, metadataBase).toString());
};

export const buildPageMetadata = (
  pageKey: keyof typeof pageSeo,
  locale: string
): Metadata => {
  const resolvedLocale = isAppLocale(locale) ? locale : routing.defaultLocale;
  const pageConfig = pageSeo[pageKey];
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
  };
};
