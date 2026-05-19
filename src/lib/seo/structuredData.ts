import { routing } from "@/i18n/routing";
import {
  buildTopicRouteSegment,
  getMetadataBase,
  pageSeo,
  siteSeo,
} from "@/lib/seo/metadata";

type AppLocale = (typeof routing.locales)[number];
type SeoPageKey = keyof typeof pageSeo;

type StructuredDataValue =
  | string
  | number
  | boolean
  | null
  | ReadonlyArray<StructuredDataValue>
  | { [key: string]: StructuredDataValue };

type StructuredDataNode = { [key: string]: StructuredDataValue };

type BreadcrumbItem = {
  name: string;
  path: string;
};

const schemaContext = "https://schema.org";

const homeLabelByLocale: Record<AppLocale, string> = {
  en: "Home",
  es: "Inicio",
};

const pageLabelByKey: Record<
  Exclude<SeoPageKey, "privacyPolicy" | "termsOfUse" | "play" | "triviaTopics" | "crosswordTopics">,
  Record<AppLocale, string>
> = {
  home: {
    en: "Home",
    es: "Inicio",
  },
  trivia: {
    en: "Trivia",
    es: "Trivia",
  },
  crossword: {
    en: "Crossword",
    es: "Crucigrama",
  },
  miniCrossword: {
    en: "Mini Crossword",
    es: "Mini crucigrama",
  },
};

const pageTypeByKey: Record<
  Extract<SeoPageKey, "home" | "trivia" | "crossword" | "miniCrossword">,
  "WebPage" | "CollectionPage"
> = {
  home: "WebPage",
  trivia: "CollectionPage",
  crossword: "CollectionPage",
  miniCrossword: "CollectionPage",
};

const topicNameByKey: Record<
  Extract<SeoPageKey, "trivia" | "crossword" | "miniCrossword">,
  Record<AppLocale, string>
> = {
  trivia: {
    en: "Trivia games",
    es: "Juegos de trivia",
  },
  crossword: {
    en: "Crossword puzzles",
    es: "Crucigramas",
  },
  miniCrossword: {
    en: "Mini crossword puzzles",
    es: "Mini crucigramas",
  },
};

const resolveLocale = (locale: string): AppLocale =>
  routing.locales.includes(locale as AppLocale)
    ? (locale as AppLocale)
    : routing.defaultLocale;

const getLocalizedPagePath = (
  locale: AppLocale,
  pageKey: SeoPageKey
): `/${string}` => {
  const pagePath = pageSeo[pageKey].path;

  return (pagePath ? `/${locale}${pagePath}` : `/${locale}`) as `/${string}`;
};

const getTopicPagePath = (
  locale: AppLocale,
  pageKey: Extract<SeoPageKey, "trivia" | "crossword">,
  topicName: string
): `/${string}` =>
  `${getLocalizedPagePath(locale, pageKey)}/${buildTopicRouteSegment(topicName)}` as `/${string}`;

const getAbsoluteUrl = (path: string) =>
  new URL(path, getMetadataBase()).toString();

const buildPageNode = ({
  locale,
  pageKey,
  name,
  description,
  path,
  aboutName,
}: {
  locale: AppLocale;
  pageKey: Extract<SeoPageKey, "home" | "trivia" | "crossword" | "miniCrossword">;
  name: string;
  description: string;
  path: string;
  aboutName?: string;
}): StructuredDataNode => {
  const url = getAbsoluteUrl(path);
  const websiteId = `${getMetadataBase().toString()}#website`;
  const organizationId = `${getMetadataBase().toString()}#organization`;

  return {
    "@context": schemaContext,
    "@type": pageTypeByKey[pageKey],
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: locale,
    isPartOf: {
      "@id": websiteId,
    },
    publisher: {
      "@id": organizationId,
    },
    ...(aboutName
      ? {
          about: {
            "@type": "Thing",
            name: aboutName,
          },
        }
      : {}),
    breadcrumb: {
      "@id": `${url}#breadcrumb`,
    },
  };
};

const buildBreadcrumbNode = (
  items: BreadcrumbItem[]
): StructuredDataNode => {
  const breadcrumbUrl = getAbsoluteUrl(items[items.length - 1].path);

  return {
    "@context": schemaContext,
    "@type": "BreadcrumbList",
    "@id": `${breadcrumbUrl}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: getAbsoluteUrl(item.path),
    })),
  };
};

export const buildGlobalStructuredData = (): StructuredDataNode[] => {
  const baseUrl = getMetadataBase().toString();
  const organizationId = `${baseUrl}#organization`;
  const websiteId = `${baseUrl}#website`;

  return [
    {
      "@context": schemaContext,
      "@type": "Organization",
      "@id": organizationId,
      name: siteSeo.siteName,
      url: baseUrl,
      logo: getAbsoluteUrl("/favicon/apple-touch-icon.png"),
    },
    {
      "@context": schemaContext,
      "@type": "WebSite",
      "@id": websiteId,
      url: baseUrl,
      name: siteSeo.siteName,
      inLanguage: routing.locales,
      publisher: {
        "@id": organizationId,
      },
    },
  ];
};

export const buildPageStructuredData = (
  pageKey: Extract<SeoPageKey, "home" | "trivia" | "crossword" | "miniCrossword">,
  locale: string
): StructuredDataNode[] => {
  const resolvedLocale = resolveLocale(locale);
  const pagePath = getLocalizedPagePath(resolvedLocale, pageKey);
  const pageCopy = pageSeo[pageKey].copy[resolvedLocale];

  const pageNode = buildPageNode({
    locale: resolvedLocale,
    pageKey,
    name: pageCopy.title,
    description: pageCopy.description,
    path: pagePath,
    aboutName:
      pageKey === "home" ? undefined : topicNameByKey[pageKey][resolvedLocale],
  });

  const breadcrumbItems: BreadcrumbItem[] =
    pageKey === "home"
      ? [
          {
            name: homeLabelByLocale[resolvedLocale],
            path: pagePath,
          },
        ]
      : [
          {
            name: homeLabelByLocale[resolvedLocale],
            path: getLocalizedPagePath(resolvedLocale, "home"),
          },
          {
            name: pageLabelByKey[pageKey][resolvedLocale],
            path: pagePath,
          },
        ];

  return [pageNode, buildBreadcrumbNode(breadcrumbItems)];
};

export const buildTopicPageStructuredData = (
  pageKey: Extract<SeoPageKey, "trivia" | "crossword">,
  locale: string,
  topicName: string
): StructuredDataNode[] => {
  const resolvedLocale = resolveLocale(locale);
  const pagePath = getTopicPagePath(resolvedLocale, pageKey, topicName);
  const pageCopy =
    pageKey === "trivia"
      ? resolvedLocale === "es"
        ? {
            title: `Trivia de ${topicName} | Pausa`,
            description: `Jugá una trivia sobre ${topicName} y poné a prueba tu conocimiento con preguntas temáticas.`,
          }
        : {
            title: `${topicName} Trivia | Pausa`,
            description: `Play a trivia game about ${topicName} and test your knowledge with themed questions.`,
          }
      : resolvedLocale === "es"
        ? {
            title: `Crucigrama de ${topicName} | Pausa`,
            description: `Resolvé un crucigrama temático sobre ${topicName} con pistas hechas alrededor de este tema.`,
          }
        : {
            title: `${topicName} Crossword | Pausa`,
            description: `Play a themed crossword about ${topicName} and solve clues built around this topic.`,
          };

  const pageNode = buildPageNode({
    locale: resolvedLocale,
    pageKey,
    name: pageCopy.title,
    description: pageCopy.description,
    path: pagePath,
    aboutName: topicName,
  });

  return [
    pageNode,
    buildBreadcrumbNode([
      {
        name: homeLabelByLocale[resolvedLocale],
        path: getLocalizedPagePath(resolvedLocale, "home"),
      },
      {
        name: pageLabelByKey[pageKey][resolvedLocale],
        path: getLocalizedPagePath(resolvedLocale, pageKey),
      },
      {
        name: topicName,
        path: pagePath,
      },
    ]),
  ];
};
