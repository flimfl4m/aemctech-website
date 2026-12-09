import { useEffect, useState, useSyncExternalStore } from 'react';
import { getCatalog } from '../lib/api';
import type { Priced } from '../lib/types';
import { getCart, saveCart, serverCart, subscribeCart } from './store';

export interface Line { slug: string; qty: number; info: Priced; unit: number }
/** The cart with today's prices. Anything no longer for sale drops out, with a notice. */
export function useCart() {
  const cart = useSyncExternalStore(subscribeCart, getCart, serverCart);
  const [prices, setPrices] = useState<Record<string, Priced> | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [gone, setGone] = useState(0);
  const load = () => getCatalog(true).then((c) => {
    const keep = Object.fromEntries(Object.entries(getCart()).filter(([s]) => c.prices[s]));
    const lost = Object.keys(getCart()).length - Object.keys(keep).length;
    if (lost) { saveCart(keep); setGone((g) => g + lost); }
    setPrices(c.prices); setState('ready');
  }, () => setState('failed'));
  useEffect(() => { load(); }, []);
  const lines: Line[] = prices ? Object.entries(cart).filter(([s]) => prices[s]).map(([slug, qty]) => ({ slug, qty, info: prices[slug], unit: prices[slug].salePrice ?? prices[slug].price })) : [];
  return { lines, state, gone, reload: load, subtotal: lines.reduce((a, l) => a + l.unit * l.qty, 0) };
}
