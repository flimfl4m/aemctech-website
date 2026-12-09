import type { CatalogData, NewsData, PostData, ProductData } from './types';

export class NotFound extends Error {}
const cache = new Map<string, Promise<any>>();

async function get<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (r.status === 404 || r.status === 400) throw new NotFound(url);
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) throw new Error(`${url}: ${r.status}`);
  return r.json();
}
/** One request per address and visit; a failure is forgotten so the next try asks again. */
function once<T>(url: string): Promise<T> {
  let p = cache.get(url);
  if (!p) { p = get<T>(url); cache.set(url, p); p.catch(() => cache.delete(url)); }
  return p;
}
export const getCatalog = (fresh = false) => (fresh && cache.delete('/api/catalog.php'), once<CatalogData>('/api/catalog.php'));
export const getNews = () => once<NewsData>('/api/news.php');
export const getProduct = (slug: string) => once<ProductData | { redirect: string }>(`/api/product.php?slug=${encodeURIComponent(slug)}`);
export const getPost = (slug: string) => once<PostData | { redirect: string }>(`/api/news.php?slug=${encodeURIComponent(slug)}`);

export interface PostResult { ok: boolean; status: number; errors?: Record<string, string>; error?: string; [k: string]: any }
export async function post(url: string, body: object): Promise<PostResult> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    return { ...j, ok: r.ok && j.ok === true, status: r.status };
  } catch {
    return { ok: false, status: 0, error: 'network' };
  }
}
