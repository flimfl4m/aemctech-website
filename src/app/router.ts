import { flushSync } from 'react-dom';
import type { ComponentType } from 'react';
import { findRoute, type Route } from '../routes';
import { NotFound } from '../lib/api';
import type { Head, PageProps } from '../lib/types';
import { applyHead } from './head';
import { arm, fadeIn, fadeOut, frameNow, glide, hold, jump, motionOk, noFade, placeOf, release, type Ground } from '../motion/core';

export interface View { path: string; route: Route; Page: ComponentType<PageProps>; data: any; head: Head; /** what the header stands on at the top of the page */ ground: Ground }

/** The route's module and data, both ready before anything is swapped. */
export async function loadView(path: string, given?: any): Promise<View> {
  const hit = findRoute(path);
  if (!hit) throw new NotFound(path);
  const [mod, data] = await Promise.all([
    hit.route.load(),
    given !== undefined ? given : hit.route.data ? hit.route.data(hit.slug).catch((e: unknown) => { if (e instanceof NotFound || hit.route.match) throw e; return null; }) : null,
  ]);
  if (data?.redirect) return loadView(hit.route.name === 'product' ? `/product/${data.redirect}/` : `/${data.redirect}/`);
  return { path, route: hit.route, Page: mod.default, data, head: data?.head ?? mod.head!(path), ground: (typeof mod.ground === 'function' ? mod.ground(path) : mod.ground) ?? 'light' };
}

let set: (v: View) => void = () => {};
let current: View;
export const currentPath = () => current?.path ?? location.pathname;

export function announce(text: string) {
  const n = document.getElementById('live');
  if (n) { n.textContent = ''; setTimeout(() => { n.textContent = text; }, 60); }
}

// ---------------------------------------------------------------- places
// Every history entry has a key. Its scroll position is kept here as the visitor scrolls, and in the entry itself for a reload.
const places = new Map<string, number>();
let key = '';
const newKey = () => Math.random().toString(36).slice(2, 9);
/** Small facts that belong to this history entry and come back with Back, Forward and a reload, such as the chosen filter. */
export const recall = () => (history.state ?? {}) as Record<string, any>;
export const remember = (facts: Record<string, unknown>, url?: string) => history.replaceState({ ...history.state, ...facts }, '', url);
/** Writes the position into the entry, unless Back has already moved on to another one while its page still loads. */
const saveY = () => { if (history.state?.k === key) remember({ y: Math.round(scrollY) }); };

const targetOf = (hash: string) => { try { return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch { return null; } };
/** The target gets the focus, so that Tab goes on from there. A form is ready to type in: its first field has it. */
function focusOn(el: HTMLElement) {
  const field = el.id === 'quote' ? el.querySelector<HTMLElement>('form:not([inert]) :is(input, select, textarea):not([tabindex="-1"])') : null;
  if (!field && !el.hasAttribute('tabindex') && !el.matches('a, button, input, select, textarea')) el.tabIndex = -1;
  (field ?? el).focus({ preventScroll: true });
}
export function goHash(hash: string, smooth: boolean) {
  const el = targetOf(hash);
  if (!el) return false;
  if (smooth) glide(() => placeOf(el), () => focusOn(el), (el.closest<HTMLElement>('[data-ground]')?.dataset.ground ?? 'light') as Ground);
  else { hold(() => placeOf(el)); focusOn(el); }
  return true;
}

// ---------------------------------------------------------------- the line along the top, only when loading takes longer than 200 ms
let line: HTMLElement | null = null, lineTimer = 0;
function busy(on: boolean) {
  clearTimeout(lineTimer);
  if (on) {
    if (line) return;
    lineTimer = window.setTimeout(() => {
      line = document.createElement('div');
      line.className = 'load';
      document.body.append(line);
      if (motionOk()) line.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(.55)', offset: 0.12 }, { transform: 'scaleX(.9)' }], { duration: 8000, easing: 'ease-out', fill: 'forwards' });
    }, 200);
  } else if (line) {
    const l = line; line = null;
    l.animate([{ transform: getComputedStyle(l).transform, opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.5 }, { transform: 'none', opacity: 0 }], { duration: 320, fill: 'forwards' }).finished.finally(() => l.remove());
  }
}

// ---------------------------------------------------------------- going somewhere
interface Trip { view: View; u: URL; replace?: boolean }
let turn = 0, going = '', fading = false;
/** The newest page that is loaded and not yet shown. */
let ready: Trip | null = null;
const settled = () => { going = ''; busy(false); };

function show({ view, u, replace }: Trip, pop: boolean) {
  release();
  u.pathname = view.path;
  if (pop) { key = history.state?.k ?? newKey(); if (!history.state?.k) remember({ k: key }); } else { if (!replace) saveY(); key = newKey(); history[replace ? 'replaceState' : 'pushState']({ k: key, y: 0 }, '', u); }
  const y = pop ? places.get(key) ?? history.state?.y ?? 0 : 0;
  current = view;
  // The header takes the new page's ground in one step. After Back it does not slide either.
  const html = document.documentElement;
  html.dataset.cut = pop ? 'back' : 'on';
  flushSync(() => set(view));
  applyHead(view.head);
  // Scroll first, then look at what is on screen: the reveal and the header both go by that.
  // Focus: the new page's name. After Back and Forward the page as a whole, which marks no place in it: a heading at the top
  // may belong to a stage that takes the visitor to whatever has the focus (the home film), and Back must stay where it was.
  if (pop || !goHash(u.hash, false)) {
    if (y) hold(() => y); else jump(0);
    const to = document.querySelector<HTMLElement>(pop ? 'main' : 'main h1');
    if (to) { to.tabIndex = -1; to.focus({ preventScroll: true }); }
  }
  places.set(key, scrollY);
  arm();
  frameNow(); document.body.getBoundingClientRect(); // the styles of this moment count before the transitions come back
  requestAnimationFrame(() => { delete html.dataset.cut; });
  announce(view.head.title);
}

export async function navigate(href: string, opt: { pop?: boolean; replace?: boolean } = {}) {
  const u = new URL(href, location.href);
  if (!u.pathname.endsWith('/')) u.pathname += '/';
  if (u.pathname === current.path && !opt.replace) {
    // Within the page. Anything still on its way is called off.
    if (going || fading) { turn++; ready = null; settled(); fadeIn(); }
    if (opt.pop) key = history.state?.k ?? newKey();
    else if (u.href !== location.href) { saveY(); key = newKey(); history.pushState({ k: key, y: 0 }, '', u); }
    const known = opt.pop && history.state?.k;
    if (opt.pop && !known) remember({ k: key });
    release();
    dispatchEvent(new Event('aemc:hash'));
    if (known) { const y = places.get(key) ?? history.state.y ?? 0; hold(() => y); } else if (!goHash(u.hash, !opt.pop)) glide(() => 0, () => document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true }), current.ground);
    return;
  }
  if (going === u.href && !opt.pop) return;
  // Back leaves at once: a page that was about to come in is dropped, and the one on screen stays until the other is loaded.
  if (opt.pop && fading) { ready = null; fadeIn(); }
  const me = ++turn;
  going = u.href;
  busy(true);
  let view: View;
  try { view = await loadView(u.pathname); } catch (e) {
    if (me === turn) { settled(); if (e instanceof NotFound) location.replace('/404/'); else location.assign(u.href); }
    return;
  }
  if (me !== turn) return;
  settled();
  // The open phone menu covers the page already: it lifts from the new one, which needs no fade of its own.
  if (opt.pop || !motionOk() || document.querySelector('.menu.is-open')) { ready = null; noFade(); show({ view, u, replace: opt.replace }, !!opt.pop); return; }
  ready = { view, u, replace: opt.replace };
  // A fade that is already running shows the newest page when it ends: no page comes back half-way.
  if (fading) return;
  fading = true;
  await fadeOut(view.ground);
  fading = false;
  const trip = ready as Trip | null;
  ready = null;
  if (trip) { show(trip, false); fadeIn(0); }
}

/** A quote button goes to the page's own form where there is one. */
const ownForm = (a: HTMLAnchorElement) => a.hash === '#quote' && a.pathname === '/contact-us/' && !a.search && document.querySelector('main #quote') !== null;

let started = false;
export function startRouter(view: View, setView: (v: View) => void) {
  current = view; set = setView;
  if (started) return;
  started = true;
  const was = history.state;
  key = was?.k ?? newKey();
  remember({ k: key, y: was?.y ?? 0 });
  // A reload keeps its place. The browser puts it back while the page loads (see pagehide); this only holds it, or repairs it.
  if (was?.k) { const y = was.y ?? 0; if (y && (scrollY < 2 || Math.abs(scrollY - y) < 3)) hold(() => y); } else goHash(location.hash, false);
  places.set(key, scrollY);
  history.scrollRestoration = 'manual';
  addEventListener('pagehide', () => { try { saveY(); history.scrollRestoration = 'auto'; } catch { /* the page is already gone */ } });
  addEventListener('pageshow', () => { history.scrollRestoration = 'manual'; });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a');
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
    const last = a.pathname.split('/').pop()!;
    if (last.includes('.') || /^\/(api|admin|files|uploads)\//.test(a.pathname)) return;
    if (!findRoute(a.pathname.endsWith('/') ? a.pathname : `${a.pathname}/`)) return;
    e.preventDefault();
    navigate(ownForm(a) ? `${location.pathname}${location.search}#quote` : a.href);
  });
  // The page behind a link is fetched as soon as a pointer rests on it or a finger lands.
  let rest = 0;
  const warm = (e: Event) => {
    const a = (e.target as Element).closest?.('a');
    clearTimeout(rest);
    if (!a || a.origin !== location.origin || a.pathname === current.path) return;
    const hit = findRoute(a.pathname), get = () => { if (hit) { hit.route.load().catch(() => {}); hit.route.data?.(hit.slug).catch(() => {}); } };
    if (e.type === 'pointerover') rest = window.setTimeout(get, 70); else get();
  };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('touchstart', warm, { passive: true });
  addEventListener('popstate', () => navigate(location.href, { pop: true }));
  let t = 0;
  addEventListener('scroll', () => { places.set(key, scrollY); clearTimeout(t); t = window.setTimeout(saveY, 150); }, { passive: true });
}
