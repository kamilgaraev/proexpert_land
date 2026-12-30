import {
  findMarketingSitemapRoute,
  isKnownMarketingPath,
  isMarketingNoIndexPath,
  marketingCapabilityMatrix,
  marketingCompany,
  marketingFaqs,
  getCommercialBillingPeriods,
  commercialTerms,
  freeFoundationOffer,
  fullSuiteOffer,
  getCommercialPeriodPrice,
  marketingPackages,
  marketingPaths,
  marketingSeo,
  marketingSeoLandingPages,
  normalizeMarketingPath,
  resolveMarketingCanonicalPath,
  resolveMarketingSeoKey,
} from '@/data/marketingRegistry';
import { isNewYearOfferActive } from '@/data/marketing/newYearOffer';

export interface PageSEOData {
  pageKey: string;
  pathname: string;
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  ogImage: string;
  noIndex: boolean;
  lang: string;
  statusCode: number;
  type: 'website' | 'article' | 'product';
  structuredData: unknown[];
}

export type StructuredDataNode = Record<string, unknown>;

export interface StructuredDataGraph {
  '@context': 'https://schema.org';
  '@graph': StructuredDataNode[];
}

export interface BuildStructuredDataGraphInput {
  pathname: string;
  title: string;
  description: string;
  canonicalUrl: string;
  noIndex: boolean;
  statusCode: number;
  structuredData?: unknown;
}

const BASE_URL = 'https://1мост.рф';
const OG_BASE_PATH = `${BASE_URL}/og`;
export const ROBOTS_INDEX_CONTENT = 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
export const ROBOTS_NOINDEX_CONTENT = 'noindex, nofollow, noarchive';
export const GOOGLEBOT_INDEX_CONTENT = 'index, follow, max-snippet:-1, max-image-preview:large';
export const GOOGLEBOT_NOINDEX_CONTENT = 'noindex, nofollow';
const MARKETING_OG_IMAGE_PATTERN = /^(https?:\/\/(?:www\.)?(?:prohelper\.pro|1мост\.рф|xn--1-xtbgmf\.xn--p1ai))?\/og\/([^?#]+)\.svg([?#].*)?$/i;
const ARTICLE_TITLE_MAX_LENGTH = 60;
const ARTICLE_TITLE_BRAND_SUFFIX = /\s*\|\s*(?:prohelper|мост)\s*$/i;

export const normalizeArticleTitleBrand = (title: string) => {
  const baseTitle = title.trim().replace(ARTICLE_TITLE_BRAND_SUFFIX, '').trim();

  if (!baseTitle) {
    return 'МОСТ';
  }

  const brandedTitle = `${baseTitle} | МОСТ`;

  return brandedTitle.length > ARTICLE_TITLE_MAX_LENGTH ? baseTitle : brandedTitle;
};

export const normalizeOgImageUrl = (image?: string | null) => {
  if (!image) {
    return undefined;
  }

  const rasterImage = image.replace(MARKETING_OG_IMAGE_PATTERN, '$1/og/$2.png$3');
  const match = rasterImage.match(/^(https?:\/\/(?:www\.)?(?:prohelper\.pro|1мост\.рф|xn--1-xtbgmf\.xn--p1ai))?(\/og\/[^/?#]+\.png)(\?[^#]*)?(#.*)?$/i);
  if (!match) {
    return rasterImage;
  }

  const query = new URLSearchParams(match[3] ?? '');
  query.set('v', 'bridge-20260903');
  return `${match[1] ?? ''}${match[2]}?${query.toString()}${match[4] ?? ''}`;
};

const notFoundSeo = {
  title: 'Страница не найдена | МОСТ',
  description:
    'Запрошенная страница не найдена. Перейдите к решениям МОСТ для управления строительством, снабжением и финансами.',
  keywords: 'страница не найдена, 404, МОСТ',
};

const internalPageSeoByExactPath: Record<
  string,
  { title: string; description: string; keywords?: string }
> = {
  '/login': {
    title: 'Вход в МОСТ',
    description: 'Страница входа в личный кабинет МОСТ.',
    keywords: 'вход МОСТ, личный кабинет',
  },
  '/register': {
    title: 'Регистрация в МОСТ',
    description: 'Страница регистрации в МОСТ.',
    keywords: 'регистрация МОСТ',
  },
  '/forgot-password': {
    title: 'Восстановление доступа | МОСТ',
    description: 'Страница восстановления доступа к МОСТ.',
    keywords: 'восстановление пароля МОСТ',
  },
  '/verify-email': {
    title: 'Подтверждение email | МОСТ',
    description: 'Служебная страница подтверждения электронной почты в МОСТ.',
    keywords: 'подтверждение email МОСТ',
  },
  '/email-sent': {
    title: 'Письмо отправлено | МОСТ',
    description: 'Служебная страница подтверждения отправки письма в МОСТ.',
    keywords: 'письмо отправлено МОСТ',
  },
};

const internalPageSeoByPrefix = [
  {
    prefix: '/dashboard',
    title: 'Личный кабинет МОСТ',
    description: 'Рабочее пространство МОСТ для управления проектами и организациями.',
    keywords: 'личный кабинет МОСТ',
  },
  {
    prefix: '/landing/multi-organization',
    title: 'Группа компаний | МОСТ',
    description: 'Служебный контур управления группой компаний в МОСТ.',
    keywords: 'группа компаний МОСТ',
  },
  {
    prefix: '/blog/preview',
    title: 'Предпросмотр статьи | МОСТ',
    description: 'Служебный предпросмотр статьи блога МОСТ.',
    keywords: 'предпросмотр статьи МОСТ',
  },
];

const resolveOgImageKey = (pageKey: string) => {
  if (pageKey === '404') {
    return '404';
  }

  if (
    pageKey === 'estimates' ||
    pageKey === 'incoming-control-journal' ||
    pageKey === 'construction-orders' ||
    pageKey === 'construction-tenders' ||
    pageKey === 'subcontracting' ||
    pageKey === 'find-contractor' ||
    pageKey === 'construction-brigades' ||
    pageKey === 'renovation-orders'
  ) {
    return 'default';
  }

  if (pageKey in marketingSeo || pageKey in marketingSeoLandingPages) {
    return pageKey;
  }

  return 'default';
};

const resolveGenericInternalSeo = (pathname: string) => {
  const exactMatch = internalPageSeoByExactPath[pathname];

  if (exactMatch) {
    return exactMatch;
  }

  return (
    internalPageSeoByPrefix.find((entry) => pathname.startsWith(entry.prefix)) ?? {
      title: 'Служебная страница | МОСТ',
      description: 'Служебная страница МОСТ.',
      keywords: 'служебная страница МОСТ',
    }
  );
};

const resolveClusterStructuredData = (pageKey: string, canonicalUrl: string) => {
  const clusterPage = marketingSeoLandingPages[pageKey];

  if (!clusterPage) {
    return [];
  }

  return [
    generateCommercialPageSchema({
      name: clusterPage.title,
      description: clusterPage.description,
      url: canonicalUrl,
      audience: clusterPage.audiences,
      keywords: clusterPage.supportingQueries,
    }),
    generateItemListSchema({
      name: `Связанные решения ${clusterPage.title}`,
      url: canonicalUrl,
      items: clusterPage.relatedLinks.map((link) => ({
        name: link.label,
        url: `${BASE_URL}${link.href}`,
        description: link.description,
      })),
    }),
    generateFAQSchema(clusterPage.faq),
  ];
};

export const getPageSEOData = (page: string): PageSEOData => {
  const normalizedPath = normalizeMarketingPath(page);
  const pageKey = resolveMarketingSeoKey(normalizedPath);
  const resolvedCanonicalPath = resolveMarketingCanonicalPath(normalizedPath);
  const canonicalUrl =
    resolvedCanonicalPath === marketingPaths.home
      ? `${BASE_URL}/`
      : `${BASE_URL}${resolvedCanonicalPath}`;
  const hasKnownRoute = isKnownMarketingPath(normalizedPath);
  const sitemapRoute = findMarketingSitemapRoute(normalizedPath);

  if (!hasKnownRoute) {
    return {
      pageKey: '404',
      pathname: normalizedPath,
      title: notFoundSeo.title,
      description: notFoundSeo.description,
      keywords: notFoundSeo.keywords,
      canonicalUrl: `${BASE_URL}/`,
      ogImage: `${OG_BASE_PATH}/404.png`,
      noIndex: true,
      lang: 'ru',
      statusCode: 404,
      type: 'website',
      structuredData: [],
    };
  }

  const noIndex = sitemapRoute ? false : isMarketingNoIndexPath(normalizedPath);
  const pageMeta =
    marketingSeo[pageKey] ??
    (noIndex ? resolveGenericInternalSeo(normalizedPath) : marketingSeo.home);

  const structuredData =
    pageKey === 'home'
      ? [generateFAQSchema(marketingFaqs)]
      : pageKey === 'pricing'
        ? [generatePricingSchema()]
        : resolveClusterStructuredData(pageKey, canonicalUrl);

  return {
    pageKey,
    pathname: normalizedPath,
    title: pageMeta.title,
    description: pageMeta.description,
    keywords: pageMeta.keywords ?? '',
    canonicalUrl,
    ogImage: `${OG_BASE_PATH}/${resolveOgImageKey(pageKey)}.png`,
    noIndex,
    lang: 'ru',
    statusCode: 200,
    type: pageKey === 'pricing' ? 'product' : 'website',
    structuredData,
  };
};

export const generateOrganizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${BASE_URL}/#organization`,
  name: marketingCompany.brand,
  url: BASE_URL,
  email: marketingCompany.email,
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'sales',
      email: marketingCompany.email,
      availableLanguage: ['ru'],
      areaServed: 'RU',
    },
  ],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Москва',
    addressRegion: 'Москва',
    addressCountry: 'RU',
  },
  areaServed: {
    '@type': 'Country',
    name: 'Россия',
  },
  description: marketingSeo.home.description,
});

const buildPackageOffers = () => {
  const newYear = isNewYearOfferActive();
  const periods = getCommercialBillingPeriods(newYear);
  const packageOffers = marketingPackages.flatMap((item) => {
    const isNonStablePackage = item.maturityNote
      ? /beta|alpha|early[_\s-]?access|coming[_\s-]?soon|бета|пилот|ранн(?:ий|яя|ее|ие|его|ему|им|их|ими|ем)|по мере готовности/i.test(item.maturityNote)
      : false;

    if (isNonStablePackage || item.price <= 0 || item.billingModel !== 'subscription') {
      return [];
    }

    const description = item.slug === commercialTerms.entrySlug
      ? item.description
      : `${item.description} Дополнение к оплаченному рабочему входу; его стоимость оплачивается отдельно.`;

    return createPaidOffers(item.slug, item.name, description, item.price, 'constructor');
  });

  function createPaidOffers(slug: string, name: string, description: string, monthlyPrice: number, anchor: string) {
    return periods.map((period) => {
      const entryPrice = slug === commercialTerms.entrySlug ? monthlyPrice : 0;
      const periodPrice = getCommercialPeriodPrice(monthlyPrice, period, entryPrice);
      const price = String(periodPrice.price);

      return {
        '@type': 'Offer',
        '@id': `${BASE_URL}/pricing#offer-${slug}-${period.id}`,
        url: `${BASE_URL}/pricing#${anchor}`,
        name: `${name} — ${period.label}`,
        ...(newYear && periodPrice.savings > 0 ? { priceValidUntil: '2027-01-10' } : {}),
        availability: 'https://schema.org/InStock',
        category: 'Коммерческая модель МОСТ',
        description: `${description} Оплата сразу за ${period.label}.${
          periodPrice.savings > 0 ? ` Скидка ${period.discountPercent}%.` : ''
        }`,
        price,
        priceCurrency: 'RUB',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price,
          priceCurrency: 'RUB',
          billingDuration: period.duration,
          referenceQuantity: {
            '@type': 'QuantitativeValue',
            value: period.quantity,
            unitCode: period.unitCode,
          },
        },
      };
    });
  }

  return [
    {
      '@type': 'Offer',
      '@id': `${BASE_URL}/pricing#offer-free-foundation`,
      url: `${BASE_URL}/pricing#foundation`,
      name: freeFoundationOffer.name,
      availability: 'https://schema.org/InStock',
      category: 'Коммерческая модель МОСТ',
      description: freeFoundationOffer.description,
      price: `${freeFoundationOffer.price}`,
      priceCurrency: 'RUB',
    },
    ...packageOffers,
    ...createPaidOffers(fullSuiteOffer.slug, fullSuiteOffer.name, 'Рабочий вход и шесть контуров МОСТ.', fullSuiteOffer.price, 'full-suite'),
  ];
};

export const generateWebSiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${BASE_URL}/#website`,
  publisher: { '@id': `${BASE_URL}/#organization` },
  name: marketingCompany.brand,
  url: `${BASE_URL}/`,
  description: marketingSeo.home.description,
  inLanguage: 'ru-RU',
});

export const generateSoftwareSchema = (includeOffers = false) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${BASE_URL}/#software`,
  publisher: { '@id': `${BASE_URL}/#organization` },
  name: marketingCompany.brand,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, Android, iOS',
  url: BASE_URL,
  description: marketingSeo.home.description,
  featureList: marketingCapabilityMatrix.map((capability) => capability.title),
  ...(includeOffers ? { offers: buildPackageOffers() } : {}),
});

export const generateBreadcrumbSchema = (items: Array<{ name: string; url: string }>) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

export const generateFAQSchema = (faqs: Array<{ question: string; answer: string }>) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
});

export const generatePricingSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  '@id': `${BASE_URL}/pricing#commercial-offers`,
  url: `${BASE_URL}/pricing`,
  name: `${marketingCompany.brand}: начните бесплатно, подключайте пакеты`,
  description: marketingSeo.pricing.description,
  brand: {
    '@type': 'Brand',
    name: marketingCompany.brand,
  },
  offers: buildPackageOffers(),
});

export const generateCommercialPageSchema = (page: {
  name: string;
  description: string;
  url: string;
  audience: string[];
  keywords: string[];
}) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  '@id': `${page.url}#service`,
  name: page.name,
  description: page.description,
  url: page.url,
  areaServed: 'RU',
  provider: {
    '@id': `${BASE_URL}/#organization`,
    '@type': 'Organization',
    name: marketingCompany.brand,
    url: BASE_URL,
  },
  audience: page.audience.map((item) => ({
    '@type': 'Audience',
    audienceType: item,
  })),
  serviceType: page.keywords.join(', '),
});

export const generateItemListSchema = (list: {
  name: string;
  url: string;
  items: Array<{ name: string; url: string; description?: string }>;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: list.name,
  url: list.url,
  itemListElement: list.items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    url: item.url,
    name: item.name,
    description: item.description,
  })),
});

export const generateArticleSchema = (article: {
  title: string;
  description: string;
  author: string;
  publishedTime?: string;
  modifiedTime?: string;
  image?: string;
  category: string;
  tags?: string[];
  url: string;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: article.title,
  description: article.description,
  image: normalizeOgImageUrl(article.image) ?? `${OG_BASE_PATH}/blog.png`,
  author: {
    '@type': 'Person',
    name: /^prohelper$/i.test(article.author.trim()) ? marketingCompany.brand : article.author,
  },
  publisher: {
    '@type': 'Organization',
    name: marketingCompany.brand,
  },
  ...(article.publishedTime
    ? {
        datePublished: article.publishedTime,
        dateModified: article.modifiedTime ?? article.publishedTime,
      }
    : {}),
  articleSection: article.category,
  keywords: article.tags?.join(', ') ?? '',
  mainEntityOfPage: article.url,
});

export const generateWebPageSchema = (page: {
  name: string;
  description: string;
  url: string;
  breadcrumbs?: Array<{ name: string; url: string }>;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: page.name,
  description: page.description,
  url: page.url,
  isPartOf: {
    '@id': `${BASE_URL}/#website`,
  },
  breadcrumb: page.breadcrumbs
    ? generateBreadcrumbSchema(page.breadcrumbs)
    : undefined,
  inLanguage: 'ru-RU',
});

const generateCollectionPageSchema = (page: {
  name: string;
  description: string;
  url: string;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: page.name,
  description: page.description,
  url: page.url,
  isPartOf: {
    '@id': `${BASE_URL}/#website`,
  },
  inLanguage: 'ru-RU',
});

const normalizeStructuredDataNodes = (value: unknown): StructuredDataNode[] => {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => normalizeStructuredDataNodes(item));
  }

  if (typeof value !== 'object') {
    return [];
  }

  const node = value as StructuredDataNode;
  if (Array.isArray(node['@graph'])) {
    return normalizeStructuredDataNodes(node['@graph']);
  }

  return [node];
};

const hasStructuredDataType = (node: StructuredDataNode, type: string) => {
  const nodeType = node['@type'];

  return nodeType === type || (Array.isArray(nodeType) && nodeType.includes(type));
};

const customForbiddenNodeTypes = new Set(['HowTo', 'AggregateRating', 'FAQPage']);
const customForbiddenProperties = new Set(['aggregateRating', 'review', 'reviews']);

const sanitizeCustomStructuredDataValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeCustomStructuredDataValue(item))
      .filter((item) => item !== undefined);
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  const node = value as StructuredDataNode;
  const nodeType = node['@type'];
  const isForbiddenNode = typeof nodeType === 'string'
    ? customForbiddenNodeTypes.has(nodeType)
    : Array.isArray(nodeType) && nodeType.some((type) => customForbiddenNodeTypes.has(type));

  if (isForbiddenNode) {
    return undefined;
  }

  return Object.fromEntries(
    Object.entries(node).flatMap(([key, item]) => {
      if (customForbiddenProperties.has(key)) {
        return [];
      }

      const sanitizedItem = sanitizeCustomStructuredDataValue(item);

      return sanitizedItem === undefined ? [] : [[key, sanitizedItem]];
    }),
  );
};

const normalizeCustomArticleSchema = (
  node: StructuredDataNode,
  canonicalUrl: string,
): StructuredDataNode => ({
  ...node,
  publisher: {
    '@type': 'Organization',
    '@id': `${BASE_URL}/#organization`,
    name: marketingCompany.brand,
    url: BASE_URL,
  },
  mainEntityOfPage: canonicalUrl,
});

const sanitizeStructuredDataValue = (value: unknown, allowOffers: boolean): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeStructuredDataValue(item, allowOffers));
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value as StructuredDataNode)
      .filter(([key]) => key !== '@context' && key !== 'aggregateRating' && (allowOffers || key !== 'offers'))
      .map(([key, item]) => [key, sanitizeStructuredDataValue(item, allowOffers)]),
  );
};

const stableSerialize = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as StructuredDataNode)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));

    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableSerialize(item)}`).join(',')}}`;
  }

  return JSON.stringify(value) ?? 'undefined';
};

const deduplicateStructuredDataNodes = (nodes: StructuredDataNode[]) => {
  const seen = new Set<string>();
  const seenIds = new Set<string>();

  return nodes.filter((node) => {
    const id = node['@id'];
    if (typeof id === 'string') {
      if (seenIds.has(id)) {
        return false;
      }

      seenIds.add(id);
    }

    const serialized = stableSerialize(node);
    if (seen.has(serialized)) {
      return false;
    }

    seen.add(serialized);
    return true;
  });
};

const stripTitleBrand = (title: string) => title.replace(/\s+\|\s+(?:МОСТ|ProHelper)$/i, '').trim();

const stripUrlQuery = (url: string) => url.replace(/[?#].*$/, '');

export const buildStructuredDataGraph = ({
  pathname,
  title,
  description,
  canonicalUrl,
  noIndex,
  statusCode,
  structuredData,
}: BuildStructuredDataGraphInput): StructuredDataGraph => {
  if (noIndex || statusCode !== 200) {
    return {
      '@context': 'https://schema.org',
      '@graph': [],
    };
  }

  const normalizedPath = normalizeMarketingPath(pathname);
  const pageKey = resolveMarketingSeoKey(normalizedPath);
  const isBlogArticle = /^\/blog\/[^/]+$/.test(normalizedPath);
  const normalizedCanonicalUrl = normalizedPath === '/blog' || normalizedPath.startsWith('/blog/category/')
    ? canonicalUrl.replace(/#.*$/, '')
    : stripUrlQuery(canonicalUrl);
  const currentPageName = stripTitleBrand(title);
  const breadcrumbItems = [
    { name: 'Главная', url: `${BASE_URL}/` },
    ...(normalizedPath === '/'
      ? []
      : normalizedPath.startsWith('/blog/')
        ? [
            { name: 'Блог', url: `${BASE_URL}/blog` },
            { name: currentPageName, url: normalizedCanonicalUrl },
          ]
        : [{ name: currentPageName, url: normalizedCanonicalUrl }]),
  ];
  const webPage = generateWebPageSchema({
    name: title,
    description,
    url: normalizedCanonicalUrl,
  });
  const nodes: unknown[] = [generateOrganizationSchema(), generateWebSiteSchema()];

  if (normalizedPath === marketingPaths.home) {
    nodes.push(
      generateSoftwareSchema(),
      { ...webPage, mainEntity: { '@id': `${BASE_URL}/#software` } },
      generateFAQSchema(marketingFaqs),
    );
  } else if (normalizedPath === marketingPaths.pricing) {
    nodes.push(generateBreadcrumbSchema(breadcrumbItems), webPage, generatePricingSchema());
  } else if (pageKey in marketingSeoLandingPages) {
    nodes.push(
      generateBreadcrumbSchema(breadcrumbItems),
      {
        ...webPage,
        mainEntity: { '@id': `${normalizedCanonicalUrl}#service` },
        about: { '@id': `${BASE_URL}/#software`, name: marketingCompany.brand, url: BASE_URL },
      },
      ...resolveClusterStructuredData(pageKey, normalizedCanonicalUrl),
    );
  } else if (normalizedPath === marketingPaths.blog) {
    nodes.push(
      generateBreadcrumbSchema(breadcrumbItems),
      generateCollectionPageSchema({
        name: title,
        description,
        url: normalizedCanonicalUrl,
      }),
    );
  } else {
    nodes.push(generateBreadcrumbSchema(breadcrumbItems), webPage);
  }

  const customNodes = normalizeStructuredDataNodes(structuredData)
    .filter((node) => !hasStructuredDataType(node, 'Organization') && !hasStructuredDataType(node, 'WebSite'))
    .map((node) => sanitizeCustomStructuredDataValue(node))
    .filter((node): node is StructuredDataNode => Boolean(node) && typeof node === 'object')
    .map((node) => (
      hasStructuredDataType(node, 'BlogPosting')
        ? normalizeCustomArticleSchema(node, normalizedCanonicalUrl)
        : node
    ));
  nodes.push(
    ...(isBlogArticle
      ? customNodes.filter((node) => {
          return hasStructuredDataType(node, 'BlogPosting');
        }).slice(0, 1)
      : customNodes),
  );

  const allowOffers = normalizedPath === marketingPaths.pricing;
  const sanitizedNodes = normalizeStructuredDataNodes(nodes)
    .filter((node) => {
      const nodeType = node['@type'];
      return nodeType !== 'AggregateRating'
        && nodeType !== 'HowTo'
        && !(Array.isArray(nodeType) && nodeType.includes('AggregateRating'))
        && !(Array.isArray(nodeType) && nodeType.includes('HowTo'))
        && (allowOffers || nodeType !== 'Offer');
    })
    .map((node) => sanitizeStructuredDataValue(node, allowOffers) as StructuredDataNode);

  return {
    '@context': 'https://schema.org',
    '@graph': deduplicateStructuredDataNodes(sanitizedNodes),
  };
};

export const validateSEOLength = (title: string, description: string) => {
  const warnings: string[] = [];

  if (title.length > 60) {
    warnings.push(`Title слишком длинный: ${title.length}/60 символов`);
  }
  if (title.length < 30) {
    warnings.push(`Title слишком короткий: ${title.length}/30+ символов`);
  }
  if (description.length > 160) {
    warnings.push(`Description слишком длинный: ${description.length}/160 символов`);
  }
  if (description.length < 120) {
    warnings.push(`Description слишком короткий: ${description.length}/120+ символов`);
  }

  return warnings;
};

export const generateOGImage = (page: string, title?: string) => {
  void title;

  return getPageSEOData(page).ogImage;
};
