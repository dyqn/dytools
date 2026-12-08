import { getCollection } from 'astro:content';
import type { Lang } from '../i18n/ui';

export const entryLang = (id: string): Lang => (id.split('/')[0] === 'en' ? 'en' : 'zh');

export const entrySlug = (id: string): string => id.split('/').pop() ?? id;

export async function getToolEntries(lang: Lang) {
  const entries = await getCollection('tools');
  return entries.filter((entry) => entryLang(entry.id) === lang);
}

export async function getToolEntry(lang: Lang, slug: string) {
  const entries = await getToolEntries(lang);
  return entries.find((entry) => entrySlug(entry.id) === slug);
}
