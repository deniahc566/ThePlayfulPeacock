import type { Lang } from '../engine/types';

/** Where links go. The single-file preview swaps these for an in-page version. */
export const nav = {
  path: (): string => location.pathname,
  query: (): string => (typeof location === 'undefined' ? '' : location.search),
  replace: (to: string): void => history.replaceState(null, '', to),
  go: (to: string): void => location.assign(to),
};

export const url = (lang: Lang, ...parts: string[]): string => `/${[lang === 'vi' ? 'vi' : '', ...parts].filter(Boolean).map((p) => `${p}/`).join('')}`;
export const playUrl = (lang: Lang, slug: string, n?: number): string => `${url(lang, 'play')}?game=${slug}${n ? `&n=${n}` : ''}`;
