import { SITE } from '../content/site';
import type { Head } from '../lib/types';

const ORG = {
  '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url: `${SITE.origin}/`, logo: `${SITE.origin}/icons/icon-512.png`, email: SITE.email, telephone: SITE.phone,
  address: { '@type': 'PostalAddress', streetAddress: SITE.addressParts.street, addressLocality: SITE.addressParts.city, addressRegion: SITE.addressParts.region, postalCode: SITE.addressParts.postal, addressCountry: SITE.addressParts.country },
  sameAs: SITE.social.map((s) => s.href),
};
const a = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
export const orgLd = () => ld(ORG);

/** Printed by the prerender script. PHP prints its own for published pages (Render::headHtml). */
export function headHtml(h: Head, crumb?: string): string {
  const url = SITE.origin + h.path;
  const list = [...(h.ld ?? [])];
  if (h.path === '/') list.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url });
  else if (!h.noindex && crumb) list.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.origin}/` }, { '@type': 'ListItem', position: 2, name: crumb, item: url }] });
  return (h.preload ?? '') + `<title>${a(h.title)}</title><meta name="description" content="${a(h.description)}">` + (h.noindex ? '<meta name="robots" content="noindex">' : '')
    + `<link rel="canonical" href="${a(url)}"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="en_US"><meta property="og:type" content="website"><meta property="og:title" content="${a(h.title)}"><meta property="og:description" content="${a(h.description)}"><meta property="og:url" content="${a(url)}"><meta property="og:image" content="${SITE.origin}${h.image ?? '/og/default.jpg'}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`
    + list.map(ld).join('');
}

/** After a navigation in the browser. */
export function applyHead(h: Head) {
  document.title = h.title;
  const set = (sel: string, attr: string, v: string) => document.querySelector(sel)?.setAttribute(attr, v);
  set('meta[name="description"]', 'content', h.description);
  set('link[rel="canonical"]', 'href', SITE.origin + h.path);
  set('meta[property="og:title"]', 'content', h.title);
  set('meta[property="og:description"]', 'content', h.description);
  set('meta[property="og:url"]', 'content', SITE.origin + h.path);
  set('meta[property="og:image"]', 'content', SITE.origin + (h.image ?? '/og/default.jpg'));
  let r = document.querySelector('meta[name="robots"]');
  if (h.noindex && !r) { r = document.createElement('meta'); r.setAttribute('name', 'robots'); r.setAttribute('content', 'noindex'); document.head.append(r); }
  if (!h.noindex) r?.remove();
}
