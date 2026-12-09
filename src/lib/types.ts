import type { ComponentType } from 'react';

export interface Head { title: string; description: string; path: string; image?: string; type?: string; noindex?: boolean; preload?: string; ld?: object[] }
export interface PageProps<D = any> { data: D; path: string }
export interface PageModule { default: ComponentType<PageProps>; head?: (path: string) => Head; /** what the page opens on: the header is drawn for it before the first paint */ ground?: 'night' | 'light' | ((path: string) => 'night' | 'light') }
export interface Priced { name: string; price: number; salePrice: number | null; image: string | null }
export interface CategoryInfo { slug: string; name: string; count: number; notePath: string | null; schematic: string; cardsHtml?: string }
export interface CatalogData { revision: number; html: string; /** the company's own documents, for the page head */ docsHtml: string; categories: CategoryInfo[]; prices: Record<string, Priced> }
export interface SpecRow { label: string; value: string; key?: string }
export interface ProductData {
  slug: string; name: string; /** classes for the top of the page: a long name, so that the heading keeps its place; no picture, so that the words are the stage */ size: string; sku: string; summary: string; category: { slug: string; name: string; schematic: string; notePath: string | null };
  highlights: string[]; price: number | null; salePrice: number | null;
  images: { src: string; thumb: string; srcset: string; width: number; height: number; alt: string; plate: string }[];
  specs: { title: string; rows: SpecRow[] }[]; fov: { h: number; v: number } | null; video: string; head: Head;
  mediaHtml: string; highlightsHtml: string; buyHtml: string; detailsHtml: string;
}
export interface PostCard { slug: string; title: string; date: string; iso: string; excerpt: string; image: { src: string; srcset: string; alt: string; width: number; height: number } | null }
export interface NewsData { latest: PostCard[]; count: number; listHtml: string }
export interface PostData { slug: string; title: string; date: string; iso: string; excerpt: string; video: string; head: Head; coverHtml: string; bodyHtml: string }
