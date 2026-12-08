import { localizePath, type Lang } from '../i18n/ui';

export interface ToolSeoData {
  h1: string;
  description: string;
  faq: { q: string; a: string }[];
}

export function buildToolJsonLd(
  data: ToolSeoData,
  lang: Lang,
  slug: string,
  site: URL,
): Record<string, unknown>[] {
  const pageUrl = new URL(localizePath(`/tools/${slug}/`, lang), site).href;
  const homeUrl = new URL(localizePath('/', lang), site).href;

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: data.h1,
      description: data.description,
      url: pageUrl,
      inLanguage: lang === 'en' ? 'en' : 'zh-CN',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: lang === 'en' ? 'USD' : 'CNY',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: lang === 'en' ? 'Home' : '首页',
          item: homeUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: data.h1,
          item: pageUrl,
        },
      ],
    },
  ];

  if (data.faq.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: data.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    });
  }

  return jsonLd;
}
