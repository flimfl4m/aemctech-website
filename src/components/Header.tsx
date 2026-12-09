import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { LINES, NAV, NOTES } from '../content/nav';
import { SITE } from '../content/site';
import { countCart, getCart, serverCart, subscribeCart } from '../cart/store';
import { coming, frame, groundAt, held, motionOk, onFrame, pauseScroll, type Ground } from '../motion/core';
import { Arrow, Cart, Chevron, Code, Phone } from './Icons';
import { Logo } from './Logo';
import cores from '../assets/img/lines/thermal-cores.webp';
import scopes from '../assets/img/lines/thermal-scopes.webp';
import soc from '../assets/img/lines/media-processors.webp';
import oled from '../assets/img/lines/oled-displays.webp';
import flcos from '../assets/img/lines/flcos-displays.webp';
import parts from '../assets/img/lines/components.webp';

const THUMB: Record<string, string> = { 'thermal-cores': cores, 'thermal-scopes': scopes, 'media-processors': soc, 'oled-displays': oled, 'flcos-displays': flcos, components: parts };
const cur = (path: string, at: string): 'page' | 'true' | undefined => (at === path ? 'page' : path === '/products/' && at.startsWith('/product/') ? 'true' : undefined);
/** While one of these is on screen the phone dock steps aside. */
const ASKS = 'main a[href$="#quote"], main #quote, main form, main [data-dock="off"], footer.foot';

export function Header({ path, ground }: { path: string; ground: Ground }) {
  const [panel, setPanel] = useState(false);
  const [menu, setMenu] = useState(false);
  const [thumbs, setThumbs] = useState(false);
  const head = useRef<HTMLElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuEl = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLElement>(null);
  const badge = useRef<HTMLElement>(null);
  const count = countCart(useSyncExternalStore(subscribeCart, getCart, serverCart));
  const open = useRef(false);
  const stay = useRef(0);
  const hover = useRef({ timer: 0, at: 0 });
  useEffect(() => { open.current = panel || menu; frame(); }, [panel, menu]);
  // White on the menu's night, then back (the timing is in main.css).
  useEffect(() => {
    const h = head.current!;
    if (menu) { h.dataset.menu = ''; menuEl.current!.firstElementChild!.scrollTop = 0; frame(); return; }
    if (!('menu' in h.dataset)) return;
    h.dataset.menu = 'out'; frame();
    const t = setTimeout(() => { delete h.dataset.menu; }, 300);
    return () => clearTimeout(t);
  }, [menu]);
  // The menu and the panel belong to one width each. A tablet turned on its side must not stay locked behind a menu it no longer shows.
  useEffect(() => {
    const wide = matchMedia('(min-width: 72rem)'), shut = () => { setPanel(false); setMenu(false); };
    wide.addEventListener('change', shut);
    return () => wide.removeEventListener('change', shut);
  }, []);
  useEffect(() => { clearTimeout(hover.current.timer); setPanel(false); setMenu(false); }, [path]);

  // Solid or clear, night or light, here or away: read from the page once a frame. Kept in attributes React does not write.
  useEffect(() => {
    const h = head.current!, d = dock.current!, html = document.documentElement, tint = document.querySelector('meta[name="theme-color"]');
    let last = scrollY, away = html.classList.contains('deep');
    return onFrame(() => {
      // Without the rubber band of a phone at either end, which would count as scrolling back.
      const y = Math.max(0, Math.min(scrollY, html.scrollHeight - innerHeight)), g = coming() ?? groundAt(h.offsetHeight / 2);
      // A new page that opens further down, at a target or after Back, starts with the header away, whatever page came before.
      if (html.dataset.cut) { away = true; last = y; }
      if (Math.abs(y - last) > 4) { if (scrollY !== held.y) away = y > last; last = y; }
      if (y < 160 || open.current || performance.now() < stay.current || h.querySelector(':focus-visible')) away = false;
      h.dataset.ground = g;
      // The phone's own bar around the page.
      const color = g === 'night' || h.dataset.menu === '' ? '#060d20' : '#f4f6fa';
      if (tint && tint.getAttribute('content') !== color) tint.setAttribute('content', color);
      h.toggleAttribute('data-solid', y > 2);
      h.toggleAttribute('data-away', away);
      html.classList.toggle('head-in', !away);
      const typing = document.activeElement?.matches('input:not([type="checkbox"], [type="range"]), select, textarea');
      // A low window (a phone on its side, a page zoomed in) has room for one bar at a time: the header, when it is there.
      d.toggleAttribute('data-away', y < 300 || open.current || !!typing || (!away && innerHeight < 496) || [...document.querySelectorAll(ASKS)].some((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > 60 && r.top < innerHeight - 16; }));
    });
  }, []);

  // A product went into the cart: the header comes back to show it, and the number gives a nod.
  const had = useRef(-1);
  useEffect(() => {
    const before = had.current;
    // The first time: what the cart already held, which hydration shows a moment later, is no news.
    had.current = before < 0 ? countCart(getCart()) : count;
    if (before < 0 || !count || count === before || document.documentElement.dataset.app !== 'live') return;
    stay.current = performance.now() + 2500;
    frame();
    if (motionOk()) badge.current!.animate([{ scale: 1 }, { scale: 1.35, offset: 0.35 }, { scale: 1 }], { duration: 400, easing: 'ease-out' });
  }, [count]);

  useEffect(() => {
    if (!panel && !menu) return;
    const y0 = scrollY;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (panel) toggle.current?.focus(); else burger.current?.focus(); setPanel(false); setMenu(false); }
      if (e.key === 'Tab' && menu) {
        const f = [...head.current!.querySelectorAll<HTMLElement>('a, button'), ...menuEl.current!.querySelectorAll<HTMLElement>('a')].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility === 'visible');
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i === 0) { e.preventDefault(); f.at(-1)!.focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    const out = (e: Event) => { if (panel && !(e.target as Element).closest?.('.nav__p')) setPanel(false); };
    // A link to another page leaves the sheet standing until that page is behind it. A link within this page closes it at once.
    const picked = (e: Event) => { const a = (e.target as Element).closest?.<HTMLAnchorElement>('.head a, .menu a'); if (a && (a.pathname === location.pathname || a.hash === '#quote')) { clearTimeout(hover.current.timer); setPanel(false); setMenu(false); } };
    const scrolled = () => { if (panel && Math.abs(scrollY - y0) > 60) setPanel(false); };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', out);
    document.addEventListener('focusin', out);
    document.addEventListener('click', picked);
    addEventListener('scroll', scrolled, { passive: true });
    if (menu) pauseScroll(true, 'menu');
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', out); document.removeEventListener('focusin', out); document.removeEventListener('click', picked); removeEventListener('scroll', scrolled); pauseScroll(false, 'menu'); };
  }, [panel, menu]);

  // A mouse opens the panel by resting on it. A finger never does: it has the button.
  const rest = (e: PointerEvent, on: boolean) => {
    if (e.pointerType !== 'mouse') return;
    if (on) setThumbs(true);
    clearTimeout(hover.current.timer);
    hover.current.timer = window.setTimeout(() => { setPanel(on); hover.current.at = performance.now(); }, on ? 120 : 220);
  };
  const press = () => { clearTimeout(hover.current.timer); setThumbs(true); setPanel(panel && performance.now() - hover.current.at < 500 ? true : !panel); };
  const lines = (pics: boolean) => LINES.map((l) => <li key={l.slug}><a href={`/products/#${l.slug}`}>{pics && <span className={`panel__pic ${l.slug === 'oled-displays' ? 'set-dark' : 'set'}`}>{THUMB[l.slug] ? thumbs && <img src={THUMB[l.slug]} width={144} height={108} alt="" /> : <Code />}</span>}{l.name}</a></li>);

  return (
    <>
      <header ref={head} className="head" data-ground={ground}>
        <div className="wrap head__in">
          <a className="head__logo" href="/" aria-label="AEMC Technologies, home"><Logo flat /></a>
          <nav className="nav" aria-label="Main">
            <ul>
              {NAV.map((n) => 'panel' in n ? (
                <li key={n.path} className="nav__p" onPointerEnter={(e) => rest(e, true)} onPointerLeave={(e) => rest(e, false)} onFocus={() => setThumbs(true)}>
                  <a href={n.path} aria-current={cur(n.path, path)}>{n.name}</a>
                  <button ref={toggle} type="button" aria-expanded={panel} aria-controls="lines-panel" aria-label="Product lines" onClick={press}><Chevron /></button>
                  <div id="lines-panel" className={`panel${panel ? ' is-open' : ''}`}>
                    <div className="panel__in">
                      <div><h2>Product lines</h2><ul className="panel__lines">{lines(true)}</ul></div>
                      <div className="panel__more"><h2>How it works</h2><ul>{NOTES.map((t) => <li key={t.path}><a href={t.path}>{t.name}</a></li>)}</ul><a className="btn btn--small" href="/products/#order-online">Order online</a></div>
                    </div>
                  </div>
                </li>
              ) : <li key={n.path}><a href={n.path} aria-current={cur(n.path, path)}>{n.name}</a></li>)}
            </ul>
          </nav>
          <a className={`cart-btn${count ? ' is-full' : ''}`} href="/cart/"><Cart /><span className="sr-only">Cart, items: </span><b ref={badge}>{count}</b></a>
          <a className="btn btn--primary btn--small head__quote" href="/contact-us/#quote">Get A Quote</a>
          <button ref={burger} type="button" className="burger js-only" aria-expanded={menu} aria-controls="menu" aria-label="Menu" onClick={() => setMenu(!menu)}><i /><i /></button>
          {/* Without JavaScript the same sheet opens as the target of a link. Another link closes it: its target is the fixed bar behind the header,
              always in view, so the page stays where it stands. */}
          <a className="burger burger--open" href="#menu" aria-label="Menu"><i /><i /></a>
          <a className="burger burger--shut" href="#shut" aria-label="Close the menu"><i /><i /></a>
        </div>
      </header>
      <div id="shut" className="bar" aria-hidden="true" />
      <div id="menu" ref={menuEl} className={`menu${menu ? ' is-open' : ''}`}>
        <nav aria-label="Menu">
          <ul className="menu__main">{NAV.map((n) => <li key={n.path}><a href={n.path} aria-current={cur(n.path, path)}>{n.name}</a></li>)}</ul>
          <div className="menu__sub"><h2>Product lines</h2><ul>{lines(false)}</ul></div>
          <div className="menu__sub"><h2>How it works</h2><ul>{NOTES.map((n) => <li key={n.path}><a href={n.path}>{n.name}</a></li>)}</ul></div>
          {/* The dock's two actions, which the sheet covers. */}
          <div className="menu__act"><a className="btn btn--primary" href="/contact-us/#quote">Get A Quote<Arrow /></a><a className="btn" href={SITE.tel}><Phone />Call</a></div>
        </nav>
      </div>
      <aside ref={dock} className="dock" data-away="" aria-label="Quick actions"><a href="/contact-us/#quote">Get A Quote<Arrow /></a><a href={SITE.tel}><Phone />Call</a></aside>
    </>
  );
}
