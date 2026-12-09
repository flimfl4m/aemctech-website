import { useEffect, useLayoutEffect, useRef } from 'react';
import { recall, remember } from '../app/router';
import { Closing, PageHead } from '../components/Bits';
import { restingFinder, warmCards } from '../components/finder';
import { Slot } from '../components/Islands';
import { SITE } from '../content/site';
import type { CatalogData, PageProps } from '../lib/types';
import { glide, motionOk, placeOf, scrollToEl, showAll, SLIDE } from '../motion/core';

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;
export const head = () => ({ title: 'Products: thermal cores, displays, processors | AEMC Technologies', description: 'Thermal camera cores, thermal scopes, oLED and FLCOS microdisplays, media processors and components from AEMC Technologies. Order online or request a quote.', path: '/products/' });

/** The filter bar and the list that PHP wrote, brought to life. Returns the clean-up. */
function shop(root: HTMLElement) {
  const nav = root.querySelector<HTMLElement>('.pub-chips')!, row = nav.querySelector<HTMLElement>('.pub-chips__row')!, inner = row.firstElementChild as HTMLElement, list = root.querySelector<HTMLElement>('.pub-lines')!;
  const links = [...inner.querySelectorAll<HTMLAnchorElement>('a[data-filter]')], lines = [...list.querySelectorAll<HTMLElement>('.pub-line')], heads = [...list.querySelectorAll<HTMLElement>('.pub-line__head[data-set]')];
  // The ink block is a second copy of the bar, white on ink, of which only the chosen item shows. It slides, and no word is ever ink on ink.
  const ink = document.createElement('div');
  ink.className = 'pub-chips__ink'; ink.setAttribute('aria-hidden', 'true');
  ink.append(...links.map((a) => { const s = document.createElement('span'); s.textContent = a.textContent; return s; }));
  inner.append(ink);
  let now = links[0], flat: HTMLElement | null = null;
  const mark = (slide: boolean) => {
    ink.style.transitionDuration = slide ? '' : '0s';
    ink.style.clipPath = `inset(0 ${inner.offsetWidth - now.offsetLeft - now.offsetWidth}px 0 ${now.offsetLeft}px round 11px)`;
  };
  const edges = () => { nav.toggleAttribute('data-l', row.scrollLeft > 4); nav.toggleAttribute('data-r', row.scrollLeft + row.clientWidth < row.scrollWidth - 4); };

  /** Order online is one flat grid of everything with a price. One line on its own has a plain heading, so that its products come at once. */
  const fill = (f: string) => {
    flat?.remove(); flat = null;
    if (f === 'order-online') {
      flat = document.createElement('section');
      flat.className = 'pub-line';
      flat.setAttribute('aria-labelledby', 'h-order');
      flat.innerHTML = '<header class="pub-line__head"><h2 id="h-order">Order online</h2><div class="pub-line__text"><p>Order priced products online, or ask for a quote.</p></div></header><div class="pub-grid"></div>';
      flat.lastElementChild!.append(...[...list.querySelectorAll('.pub-card[data-priced]')].map((c) => { const k = c.cloneNode(true) as HTMLElement; delete k.dataset.low; return k; }));
      list.prepend(flat);
    }
    lines.forEach((l) => { l.hidden = f !== 'all' && l.dataset.line !== f; });
    heads.forEach((h) => { for (const c of ['pub-opener', h.dataset.set!]) h.classList.toggle(c, f === 'all'); });
  };
  let turn = 0, fade: Animation | null = null;
  const choose = async (f: string, clicked: boolean) => {
    now = links.find((a) => a.dataset.filter === f) ?? links[0];
    f = now.dataset.filter!;
    links.forEach((a) => { if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    mark(clicked && motionOk());
    const l = now.offsetLeft - 48, r = now.offsetLeft + now.offsetWidth + 48 - row.clientWidth, x = row.scrollLeft;
    if (x > l || x < r) row.scrollTo({ left: x > l ? l : r, behavior: clicked && motionOk() ? 'smooth' : 'instant' });
    const me = ++turn;
    if (!clicked) { fade?.cancel(); fill(f); return; }
    if (motionOk()) {
      const o = +getComputedStyle(list).opacity;
      fade?.cancel();
      fade = list.animate([{ opacity: o }, { opacity: 0 }], { duration: 150 * o, fill: 'forwards' });
      await fade.finished.catch(() => {});
      if (me !== turn) return;
    }
    fill(f);
    showAll(list);
    const top = list.getBoundingClientRect().top;
    if (nav.getBoundingClientRect().top < 90) scrollToEl(list); else if (top > innerHeight * 0.62) glide(() => placeOf(list));
    if (!motionOk()) return;
    fade?.cancel();
    fade = list.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: SLIDE });
  };
  const click = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-filter]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (a === now) return;
    const f = a.dataset.filter!;
    remember({ filter: f }, f === 'all' ? location.pathname : `#${f}`);
    choose(f, true);
  };
  // A filter belongs to its history entry. An address such as /products/#thermal-scopes shows the whole catalog at that line; #order-online filters.
  const read = () => choose(recall().filter ?? (location.hash === '#order-online' ? 'order-online' : 'all'), false);
  read();
  edges();
  nav.dataset.live = '';

  const ro = new ResizeObserver(() => { mark(false); edges(); });
  ro.observe(inner); ro.observe(row);
  row.addEventListener('scroll', edges, { passive: true });
  nav.addEventListener('click', click);
  addEventListener('aemc:hash', read);
  return () => { turn++; ro.disconnect(); row.removeEventListener('scroll', edges); nav.removeEventListener('click', click); removeEventListener('aemc:hash', read); ink.remove(); flat?.remove(); };
}

export default function Products({ data }: PageProps<CatalogData | null>) {
  const ref = useRef<HTMLDivElement>(null);
  // A layout effect, so the filter is back in place before the router puts the page back to its old position.
  useIso(() => (ref.current!.querySelector('.pub-chips') ? shop(ref.current!) : undefined), [data]);
  useEffect(() => {
    const root = ref.current!, box = root.querySelector<HTMLElement>('[data-finder]'), off = [warmCards(root), box ? restingFinder(box, box.closest<HTMLElement>('.pub-line__head')!) : () => {}];
    return () => off.forEach((f) => f());
  }, [data]);
  return (
    <>
      <PageHead title="Products" lead="The parts that go inside: thermal cores, displays, processors and components, with the software to run them. Order priced products online, or ask for a quote." actions={data && <Slot name="docs" html={data.docsHtml} />} />
      <div className="wrap" ref={ref}>
        {data ? <Slot name="catalog" html={data.html} /> : <div className="unavailable"><h2>The catalog is not available right now</h2><p>Please call <a className="link" href={SITE.tel}>{SITE.phone}</a> or email <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a> and we will send you what you need.</p></div>}
      </div>
      <Closing title="Building something else?" text="We supply the part, engineer the device around it, or both. Tell us what you are working on." />
    </>
  );
}
