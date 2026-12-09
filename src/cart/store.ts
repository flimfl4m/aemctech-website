// The cart: slugs and quantities in the browser. Prices always come from the server.
export const CART_KEY = 'aemc-cart';
export const MAX_QTY = 20;
export const MAX_LINES = 20;
export type CartItems = Record<string, number>;

/** Anything odd in storage (bad JSON, another version, wild numbers) is dropped, never thrown. */
export function parseCart(raw: string | null): CartItems {
  try {
    const j = JSON.parse(raw ?? '');
    if (j?.v !== 1 || typeof j.items !== 'object' || !j.items) return {};
    const out: CartItems = {};
    for (const [slug, q] of Object.entries(j.items)) if (/^[a-z0-9][a-z0-9-]{0,80}$/.test(slug) && Number.isInteger(q) && (q as number) > 0 && Object.keys(out).length < MAX_LINES) out[slug] = Math.min(MAX_QTY, q as number);
    return out;
  } catch { return {}; }
}
export const withQty = (items: CartItems, slug: string, qty: number): CartItems => {
  const next = { ...items };
  const q = Math.min(MAX_QTY, Math.max(0, Math.floor(qty) || 0));
  if (!q) delete next[slug]; else if (slug in next || Object.keys(next).length < MAX_LINES) next[slug] = q;
  return next;
};

const EMPTY: CartItems = {};
let items: CartItems | null = null;
const subs = new Set<() => void>();
const read = () => { try { return localStorage.getItem(CART_KEY); } catch { return null; } };
export const getCart = (): CartItems => (items ??= typeof localStorage === 'undefined' ? EMPTY : parseCart(read()));
export const serverCart = () => EMPTY;
export function saveCart(next: CartItems) {
  items = next;
  try { localStorage.setItem(CART_KEY, JSON.stringify({ v: 1, items })); } catch { /* private mode: the cart lives for this visit */ }
  subs.forEach((f) => f());
}
export const subscribeCart = (f: () => void) => {
  subs.add(f);
  const other = (e: StorageEvent) => { if (e.key === CART_KEY) { items = parseCart(e.newValue); f(); } };
  addEventListener('storage', other);
  return () => { subs.delete(f); removeEventListener('storage', other); };
};
export const addToCart = (slug: string, qty: number) => saveCart(withQty(getCart(), slug, (getCart()[slug] ?? 0) + qty));
export const countCart = (c: CartItems) => Object.values(c).reduce((a, b) => a + b, 0);
