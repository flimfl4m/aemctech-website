// The home page's first screen and its film: one sticky night stage. The markup is a complete page by itself (no JavaScript, reduced motion, data saving, a very low window): hero, the core taken apart, four services.
// With html.stage the same elements lie on top of each other in the stage (home.css). The closed picture and its viewfinder belong to the stage, so they stand there from the first paint; when the layers have arrived a canvas takes over in exactly the same place (src/core/view.ts), and src/core/film.ts says what it shows at every scroll position.
// The camera and the parts follow the scroll while the page moves; once it stands, the film finishes the move by itself (restFor), so every stop is a composed picture. Words, phone, cloud and viewfinder change when a position is passed, and always finish.
import { useEffect, useRef } from 'react';
import { HOME } from '../content/home';
import { chapterAt, filmAt, heroCamera, reach, REST, restAt, restFor, scrollAt, START, state } from '../core/film';
import meta from '../core/layers.json';
import { PARTS, smoother, type Camera } from '../core/space';
import type { CoreView } from '../core/view';
import { finePointer, glide, jump, motionOk, onFirstInput, onFrame } from '../motion/core';
import { labelsFor } from '../schematics/labels';
import { Figures, Go, nb } from './Bits';
import { Arrow } from './Icons';
import { Cloud, Handset } from './Handset';
import { APART, CLOSED, HOT, Pic } from './Pics';

/** The desktop stage, words beside the picture: wide and not upright. home.css asks the same. */
const WIDE = '(min-width: 64rem) and (orientation: landscape)', SIZES = `${WIDE} 50vw, 94vw`;
export const FILM_PRELOAD = `<link rel="preload" as="image" type="image/avif" imagesrcset="${CLOSED.avif}" imagesizes="${SIZES}" fetchpriority="high">`;
const LABELS = labelsFor('thermal-core').map((l) => ({ ...l, text: nb(l.text).replace('Non-', 'Non\u2011').replace('AI SDK', 'AI\u00a0SDK').replace(/ – /g, '\u00a0–\u2060\u00a0') })), { inside } = HOME, S = meta.stills.closed;
const NAMES = [null, inside.title, inside.services[0].name, inside.services[1].name, inside.layers, inside.services[2].name, inside.services[3].name];
/** The viewfinder's resting place as fractions of the closed picture. */
const AT = { x: (S.cx + REST.x * S.ppm) / S.w, y: (S.cy - REST.y * S.ppm) / S.h, w: (REST.w * S.ppm) / S.w };
const pc = (v: number) => `${(v * 100).toFixed(3)}%`;
const toward = (v: number, to: number, e: number, near: number) => (Math.abs(to - v) < near ? to : v + (to - v) * e);

const VEIL = [[0, 1], [0.3, 0.92], [0.6, 0.52], [0.85, 0.12], [1, 0]] as const, TOUCH = ['touchstart', 'touchend', 'touchcancel'] as const;
/** How far, in film progress, the words may run ahead of the picture. FRAME: the widest composition, in rem. */
const LEAD = 0.012, FRAME = 120;
/** The parts each chapter's caption names. */
const OWN: Record<string, string[]> = { 2: ['lens', 'frame', 'detector'], 3: ['board', 'rear'] };

export const Corners = () => <><i /><i /><i /><i /></>;

export function Film() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!, $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s)!, $$ = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
    if (!document.documentElement.classList.contains('stage')) return;
    const film = $('.film'), canvas = $<HTMLCanvasElement>('.film__view'), core = $('.core'), img = $<HTMLImageElement>('.core__pic img'), finder = $('.film__finder'), sweep = $('.sweep');
    const words = $$('[data-ch]'), caps = $$('.cap'), parts = $$('.parts li'), marks = $$('.marks button');
    const low = matchMedia('(min-height: 35rem)'), big = matchMedia(WIDE);
    let on = false, wide = true, W = 1, H = 1, w = 1, h = 1, dpr = 1, top = 0, travel = 1, hero: Camera | null = null, rest = { x: 0, y: 0, w: 0, h: 0 };
    /** The width the shots are composed for, in the middle of a wider stage (home.css: --fr). */ let fr = 1;
    /** Where the header ends when it is there, plus a little air: on a phone's stage the picture stays below it. And where the phone's four names end (on a desktop: the last two chapters' words): the closed device beside the phone stays below them. */ let clear = 80, names = 0;
    let want = START, shown = -1, speed = 0, pace = 18, raf = 0, last = 0, dead = false, view: CoreView | null = null, live = false;
    /** The shot the film went on to by itself; the page's own place counts again when it passes that, or turns back. */ let kept: number | null = null;
    let way = 0, turn = 0, y0 = -1, finger = false, idle = 0;
    /** 0: the closed picture's pose, 1: the film's. Less than 1 only just after a late takeover. */ let into = 1;
    const aim = { x: 0, y: 0 }, off = { x: 0, y: 0 }, pass = { x: 0, y: 0, w: 0, h: 0, at: 0, to: 0, side: -1 }, s = state(START, 1, true), zero = state(START, 1, true), heat = { x: 0, y: 0, w: 0, h: 0 };

    const measure = () => {
      on = low.matches; wide = big.matches; W = film.clientWidth; H = film.clientHeight; fr = wide ? Math.min(W, FRAME * parseFloat(getComputedStyle(document.documentElement).fontSize)) : W;
      const a = film.getBoundingClientRect(), b = core.getBoundingClientRect(), j = el.getBoundingClientRect();
      top = j.top + scrollY; travel = Math.max(1, j.height - H);
      if (!on) return;
      w = canvas.clientWidth; h = canvas.clientHeight; dpr = Math.min(2, devicePixelRatio, Math.sqrt(7e6 / (w * h))); clear = (document.querySelector('.head')?.getBoundingClientRect().height ?? 72) + 8;
      const phone = $('.handsets .handset'), opts = $('.opts'); names = wide ? Math.max(...words.filter((x) => +x.dataset.ch! > 4).map((x) => x.offsetTop + x.offsetHeight)) + 24 : phone.offsetTop + opts.offsetTop + opts.offsetHeight + 10;
      const box = { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
      hero = heroCamera(box, w, h, S, dpr);
      rest = { x: box.x + AT.x * box.w, y: box.y + AT.y * box.h, w: AT.w * box.w, h: AT.w * box.w * 0.75 };
      // A short phone has no room for both sentences of a chapter and the name of the part it lights: the sentences stay, the name is given again with all six.
      film.dataset.crowd = words.filter((x) => { const c = OWN[x.dataset.ch!]; return c && caps.some((p) => c.includes(p.dataset.part!) && p.offsetTop < x.offsetTop + x.offsetHeight + 12); }).map((x) => x.dataset.ch).join(' ');
    };
    const scrolled = () => Math.min(1, Math.max(0, (scrollY - top) / travel));
    /** Where the page stands when a chapter's picture does. */
    const place = (chapter: number) => (on ? top + (chapter ? scrollAt(restAt(chapter), wide) : 0) * travel : Math.max(0, words.find((x) => +x.dataset.ch! === chapter)!.getBoundingClientRect().top + scrollY - 110));
    const ask = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); };
    const set = (e: HTMLElement, k: string, v: boolean) => { if (k in e.dataset !== v) { if (v) e.dataset[k] = ''; else delete e.dataset[k]; } };

    let chapter = -1, caption = '', over = '';
    /** The words. Only touches the page when something changes. They follow the scroll, a moment ahead of the picture, so a text has left before the parts that cross its place arrive;
     *  never further ahead than LEAD, so after a fast flick a text waits for its picture instead of standing in the shots the film still passes on its way. */
    const say = () => {
      const now = chapterAt(Math.min(shown + LEAD, Math.max(shown - LEAD, want)));
      if (now !== chapter) {
        film.dataset.at = `${now}`; film.style.setProperty('--dir', now < chapter ? '-1' : '1'); chapter = now;
        for (const e of words) set(e, 'on', +e.dataset.ch! === chapter);
        marks.forEach((m, i) => { set(m, 'past', i + 1 < chapter); if (i + 1 === chapter) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); });
      }
      // With all six apart a phone has one caption too, for the part in the viewfinder; a wider stage has room for every text.
      const cap = s.chapter !== chapter ? '' : chapter === 4 && s.names ? s.over : s.caption ?? '';
      if (cap !== caption) { caption = cap; for (const e of caps) set(e, 'on', e.dataset.part === caption); }
      if (s.over !== over) { over = s.over; for (const e of parts) set(e, 'now', e.dataset.part === over); }
      set(film, 'names', chapter === 4 && shown > 0.652 && shown < 0.758); set(film, 'phone', s.phone && chapter > 4);
    };
    const paint = () => {
      state(shown, w / h, wide, hero, s, fr / W);
      // Below the desktop the header comes back over the top of the stage: a shot that reaches up there is drawn smaller, on the same ground line, from the moment the hero has gone. So is the closed device that would touch the words or names above it.
      const t = reach(s, w / h) * h, late = smoother((shown - 0.76) / 0.025), top = wide ? names * late : Math.max(clear, clear + (names - clear) * late);
      if (t < top) state(shown, w / h, wide, hero, s, fr / W, 1 - smoother((shown - START) / 0.03) * (1 - Math.max(0.78, (h - top) / (h - t))));
      say();
      // The hero's viewfinder: follows the pointer at rest, and leaves to the right with the first scroll.
      const go = smoother((shown - START) / 0.045), x = off.x * (1 - go) + go * (W - rest.x + 8), y = off.y * (1 - go), moved = shown > START + 1e-5;
      finder.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0)` : ''; ($('.film__heat')).style.transform = x || y ? `translate3d(${-x}px, ${-y}px, 0)` : '';
      set(finder, 'gone', go >= 1); set(finder, 'bare', live && moved);
      // The one that crosses the six parts keeps its size. It appears on the first of them and goes from the last, a short step along its way.
      if (s.names) { pass.w = s.finder.w * w; pass.h = s.finder.h * h; pass.x = s.finder.x * w; pass.y = s.finder.y * h; }
      const px = pass.x + (1 - pass.at) * pass.side * Math.min(56, W * 0.06), seen = live && pass.at > 0 && pass.w > 0;
      set(sweep, 'on', seen);
      if (seen) { sweep.style.opacity = `${pass.at}`; sweep.style.transform = `translate3d(${px}px, ${pass.y}px, 0)`; if (sweep.dataset.w !== `${pass.w | 0}`) { sweep.dataset.w = `${pass.w | 0}`; sweep.style.width = `${pass.w}px`; sweep.style.height = `${pass.h}px`; } }
      if (!live) return;
      let hot = false;
      if (seen) { heat.x = px; heat.y = pass.y; heat.w = pass.w; heat.h = pass.h; hot = true; } else if (moved && go < 1) { heat.x = rest.x + x; heat.y = rest.y + y; heat.w = rest.w; heat.h = rest.h; hot = true; }
      if (into < 1) { const e = smoother(into), c = s.camera, o = state(START, w / h, wide, hero, zero, fr / W).camera; c.mm = Math.exp(Math.log(o.mm) * (1 - e) + Math.log(c.mm) * e); for (const k of ['at', 'sx', 'sy'] as const) c[k] = o[k] + (c[k] - o[k]) * e; c.px = e ? 0 : o.px; for (const n of PARTS) { s.z[n] *= e; s.light[n] *= e; } hot = false; }
      view!.draw(s, { w, h, dpr, light: s.light, heat: hot ? heat : null, warm: seen ? pass.at : 1 });
      // Parts that travel past the words go into the dark first.
      if (s.veil) { const c = canvas.getContext('2d')!, u = canvas.width / w, x0 = ((W - fr) / 2) * u, e = x0 + fr * 0.412 * u, g = c.createLinearGradient(x0 + fr * 0.34 * u, 0, e, 0); for (const [at, a] of VEIL) g.addColorStop(at, `rgb(0 0 0 / ${s.veil * a})`); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(0, 0, e, canvas.height); c.globalCompositeOperation = 'source-over'; }
    };
    /** All six parts stand still: the viewfinder may cross them. */ const still = () => s.names && shown > 0.655 && shown < 0.755;
    const tick = (now: number) => {
      raf = 0;
      if (!on) return;
      // A frame after a pause counts as one frame; a slow machine still keeps up.
      const dt = now - last > 400 ? 16 : Math.min(100, now - last); last = now;
      follow();
      if (shown < 0) { want = restFor(want, 0); shown = want; if (want !== filmAt(scrolled(), wide)) kept = want; }
      // A spring without overshoot: quick behind the wheel, calm when the film finishes a move by itself.
      pace += ((kept === null ? 18 : 7.5) - pace) * (1 - Math.exp(-dt / 140));
      const t = dt / 1000, d = shown - want, c = speed + pace * d, f = Math.exp(-pace * t);
      shown = Math.min(1, Math.max(START, want + (d + c * t) * f)); speed = (speed - pace * c * t) * f;
      if (Math.abs(shown - want) < 2e-5 && Math.abs(speed) < 1e-3) { shown = want; speed = 0; }
      if (into < 1) into = Math.min(1, into + dt / 750);
      const e = 1 - Math.exp(-dt / (aim.x || aim.y ? 130 : 240)); off.x = toward(off.x, aim.x, e, 0.05); off.y = toward(off.y, aim.y, e, 0.05);
      pass.at = pass.to > pass.at ? Math.min(1, pass.at + dt / 320) : Math.max(pass.to, pass.at - dt / 160);
      paint();
      const to = still() && live && into === 1 ? 1 : 0; if (to !== pass.to) { pass.to = to; pass.side = shown >= 0.705 ? 1 : -1; }
      if (shown !== want || into < 1 || off.x !== aim.x || off.y !== aim.y || pass.at !== pass.to) ask();
    };
    /** What the page's place asks for. */
    const follow = () => {
      const y = scrollY, d = y - y0;
      if (!d) return;
      const p = filmAt(scrolled(), wide);
      if (y0 < 0) { want = p; kept = null; }
      else {
        if (Math.sign(d) === way) turn = 0; else if ((turn += Math.abs(d)) > 12 || !way) { if (way) kept = null; way = Math.sign(d); turn = 0; }
        want = kept === null ? p : way > 0 ? Math.max(kept, p) : Math.min(kept, p); if (want === p) kept = null;
      }
      y0 = y; wake();
    };
    /** The page has stood for a moment and no finger is on it: the film goes on to a still shot. */
    const wake = () => { clearTimeout(idle); idle = window.setTimeout(() => { if (finger || !on || dead) return; const g = restFor(want, way); if (g !== want) { kept = want = g; ask(); } }, 150); };

    /** The canvas takes over in the closed picture's pose; if the page has moved on meanwhile, it glides from there. */
    let wait: Promise<void> | null = null;
    const load = () => { if (!dead) wait ??= (pictures(), Promise.all([import('../core/view'), import('../core/urls')]).then(async ([{ createCoreView }, { base }]) => {
      const v = createCoreView(canvas, { base, still: img, change: ask });
      try { await v.ready; } catch { v.dispose(); return; }
      if (dead) return v.dispose();
      view = v; live = true; into = shown > START + 1e-5 && motionOk() ? 0 : 1;
      // Drawn first, shown in the same frame.
      if (on && shown >= 0) paint();
      set(film, 'live', true); ask();
      v.warm(true, false); if ((h * dpr) / (wide ? 27.5 : 26) > 29) v.warm(false, true);
    }, () => { /* offline: the picture stays */ })); };
    /** The cloud's small pictures are only ever seen on the stage, late in the film: they come with the layers, not with the page, and take the heat picture the viewfinder already has, whatever its width (one download). */
    const pictures = () => { const had = el.querySelector<HTMLImageElement>('.film__heat img')?.currentSrc; for (const i of el.querySelectorAll<SVGImageElement>('.cloud__pic[data-href]')) i.setAttribute('href', had || i.dataset.href!); };
    const soon = () => { if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1200 }); else setTimeout(load, 300); };
    if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
    onFirstInput(load);

    measure(); document.fonts?.ready.then(() => { if (!dead) measure(); });
    const offFrame = onFrame(() => { if (shown < 0) tick(performance.now()); else ask(); });
    // A new size, or a tablet turned: the same moment of the film stays on screen.
    const resize = () => {
      const p = want, c = chapter, inside = on && scrollY > top && scrollY < top + travel, w0 = W, h0 = H, was = on;
      measure();
      if (W === w0 && H === h0 && was === on) return;
      if (inside) jump(on ? top + scrollAt(p, wide) * travel : place(c));
      if (on) { if (inside) { shown = want = p; speed = way = 0; kept = null; y0 = scrollY; } else y0 = -1; pass.at = pass.to; paint(); ask(); } else for (const e of [finder, $('.film__heat')]) e.style.transform = '';
    };
    const size = new ResizeObserver(resize); size.observe(film); size.observe(core);
    addEventListener('resize', resize);

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const a = film.getBoundingClientRect(), b = core.getBoundingClientRect(), x = e.clientX - a.left, y = e.clientY - a.top, m = b.width * 0.06;
      const over = e.type === 'pointermove' && shown <= START + 1e-5 && x > b.left - a.left - m && x < b.right - a.left + m && y > b.top - a.top - m && y < b.bottom - a.top + m;
      // It stays over the device, clear of the header: never out over the empty night beside it.
      const bx = b.left - a.left, by = b.top - a.top, head = 76;
      aim.x = over ? Math.min(W - rest.w - 14, bx + b.width * 0.98 - rest.w, Math.max(bx + b.width * 0.06, x - rest.w / 2)) - rest.x : 0;
      aim.y = over ? Math.min(by + b.height * 0.92 - rest.h, Math.max(head, by + b.height * 0.05, y - rest.h / 2)) - rest.y : 0;
      ask();
    };
    const touch = (e: TouchEvent) => { finger = e.touches.length > 0; wake(); };
    for (const e of TOUCH) addEventListener(e, touch, { passive: true });
    if (finePointer()) { film.addEventListener('pointermove', move); film.addEventListener('pointerleave', move); }
    // A text, a link or a chapter mark that gets the keyboard's focus brings its chapter, so what has the focus is what is on screen. A mark that a click focuses waits for the click.
    const focus = (e: FocusEvent) => { const t = e.target as HTMLElement, m = marks.indexOf(t), c = m >= 0 ? (t.matches(':focus-visible') ? m + 1 : -1) : +(t.closest<HTMLElement>('[data-ch]')?.dataset.ch ?? -1); if (on && c >= 0 && c !== chapter) glide(() => place(c), undefined, 'night'); };
    const click = (e: MouseEvent) => { const i = marks.indexOf((e.target as HTMLElement).closest('button')!); if (i >= 0) glide(() => place(i + 1), undefined, 'night'); };
    /** Page Down, Page Up and the space bar step from chapter to chapter while the film is on screen; past the last one, to the page that follows. */
    let goal = 0, until = 0;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement, d = e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 0;
      if (!on || !d || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || t.closest(e.key === ' ' ? 'input, textarea, select, button, summary, [contenteditable], [role="button"], .menu' : 'input, textarea, select, [contenteditable], .menu')) return;
      const y = scrollY, end = top + travel, from = performance.now() < until ? goal : y > end + 1 ? 7 : chapter;
      if (y < top - 1 || y > end + H + 1 || (y > end + 1 && d > 0)) return;
      const to = Math.max(0, Math.min(7, from + d));
      if (to === from) return;
      // A second press while the page is still on its way goes one further. The glide starts after the motion core has let go of the one this key ends.
      e.preventDefault(); goal = to; until = performance.now() + 900;
      setTimeout(() => glide(() => (to > 6 ? top + travel + H : place(to)), undefined, 'night'));
    };
    el.addEventListener('focusin', focus); el.addEventListener('click', click); addEventListener('keydown', key);
    const see = new IntersectionObserver(([e]) => set(film, 'seen', e.isIntersecting)); see.observe(film);
    return () => { dead = true; cancelAnimationFrame(raf); offFrame(); size.disconnect(); see.disconnect(); removeEventListener('resize', resize); removeEventListener('keydown', key); removeEventListener('load', soon); clearTimeout(idle); for (const e of TOUCH) removeEventListener(e, touch); el.removeEventListener('focusin', focus); el.removeEventListener('click', click); film.removeEventListener('pointermove', move); film.removeEventListener('pointerleave', move); view?.dispose(); delete film.dataset.live; };
  }, []);

  const service = (i: number, ch: number) => { const x = inside.services[i]; return <article key={x.id} className="ch ch--svc" data-ch={ch}><h3>{x.name}</h3><p>{x.text[0]} {nb(x.text[1])}</p><Go href={x.href}>{x.more}</Go></article>; };
  return (
    <div ref={root} className="journey night" data-ground="night" data-dock="off">
      <div className="film">
        <section className="hero" aria-labelledby="h1" data-ch="0">
          <div className="hero__text"><h1 id="h1">{HOME.h1.map((x, i) => <span key={x}>{x}{i < 2 && ' '}</span>)}</h1><p className="lead">{HOME.lead}</p><div className="btns"><a className="btn btn--primary" href="/contact-us/#quote">Get A Quote</a><a className="btn" href="/products/">Explore Products<Arrow /></a></div></div>
          <Figures items={HOME.figures} />
        </section>
        <nav className="marks" aria-label="Inside the device">{NAMES.slice(1).map((n) => <button key={n} type="button" aria-label={n!} title={n!}><i /></button>)}</nav>
        <div className="core">
          <Pic of={CLOSED} className="core__pic" sizes={SIZES} alt="A thermal camera core with its lens" fetchPriority="high" />
          <div className="film__finder" aria-hidden="true" style={{ left: pc(AT.x), top: pc(AT.y), width: pc(AT.w) }}><div className="film__win"><div className="film__heat"><Pic of={HOT} sizes={SIZES} alt="" style={{ left: pc(-AT.x / AT.w), top: pc((-AT.y * S.h) / (AT.w * 0.75 * S.w)), width: pc(1 / AT.w) }} /></div></div><Corners /><span>Illustrative palette</span></div>
        </div>
        <section className="inside" aria-labelledby="inside">
          <div className="ch ch--title" data-ch="1"><h2 id="inside">{inside.title.split(' ').map((x, i) => <span key={x}>{i > 0 && ' '}{x}</span>)}</h2><p className="lead">{inside.intro}</p></div>
          <div className="apart"><Pic of={APART} sizes="(min-width: 64rem) 80vw, 94vw" loading="lazy" alt="The thermal core taken apart along its optical axis: lens, front frame, detector, processing board, rear board and housing" /></div>
          <div className="layers" data-ch="4"><p className="ch ch--layers">{inside.layers}</p><ol className="parts">{LABELS.map((l, i) => <li key={l.n} data-part={PARTS[i]}><b>{l.name}</b><span>{l.text}</span></li>)}</ol></div>
          <div className="services">{service(0, 2)}{service(1, 3)}{service(2, 5)}{service(3, 6)}</div>
          <div className="handsets" aria-hidden="true"><Handset sizes={SIZES} /><Cloud /></div>
        </section>
        <canvas className="film__view" aria-hidden="true" />
        <div className="sweep" aria-hidden="true"><Corners /><span>Illustrative palette</span></div>
        <div className="caps" aria-hidden="true">{LABELS.map((l, i) => <p key={l.n} className="cap" data-part={PARTS[i]}><b>{l.name}</b><span>{l.text}</span></p>)}<p className="cap cap--link"><b>{nb(inside.link.replace(' video', '\nvideo'))}</b></p></div>
      </div>
    </div>
  );
}
