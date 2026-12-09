// The motion core: one frame loop, scrolling, the reveal, the ground under a point. No GSAP in here: a drawing that needs a timeline takes it from ./gsap.
export const SLIDE = 'cubic-bezier(.16,.84,.24,1)';
export const motionOk = () => matchMedia('(prefers-reduced-motion: no-preference)').matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

// ---------------------------------------------------------------- the frame loop
const frames = new Set<() => void>();
let asked = 0;
/** Runs `f` now, and once a frame after anything that can change what is on screen: scrolling, resizing, focus, content arriving. Returns the clean-up. */
export function onFrame(f: () => void) { frames.add(f); f(); return () => void frames.delete(f); }
export const frameNow = () => frames.forEach((f) => f());
export const frame = () => { asked ||= requestAnimationFrame(() => { asked = 0; frameNow(); }); };
/** 0 when the top of `el` meets the top of the screen, 1 when its bottom meets the bottom. Silent while `el` is far away. */
export function onProgress(el: HTMLElement, f: (p: number) => void) {
  let last = -1;
  return onFrame(() => {
    const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    if (p !== last) { last = p; f(p); }
  });
}
/** What lies under a point of the screen, from the innermost [data-ground] there. */
export type Ground = 'night' | 'light';
export function groundAt(y: number): Ground {
  let g: Ground = 'light';
  document.querySelectorAll<HTMLElement>('main [data-ground], footer.foot').forEach((e) => { const r = e.getBoundingClientRect(); if (r.top <= y && r.bottom > y) g = e.dataset.ground as Ground; });
  return g;
}

// ---------------------------------------------------------------- first real input
let fired = false;
const waiting: (() => void)[] = [];
/** Work that may wait until somebody is really there, so that nothing extra loads during the page's own load. */
export function onFirstInput(f: () => void) { if (fired) f(); else waiting.push(f); }
function watchInput() {
  const evs = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown', 'scroll'] as const;
  let x = -1, y = -1;
  const go = (e: Event) => {
    if (e.type === 'pointermove') { const p = e as PointerEvent; if (x < 0 || (p.clientX === x && p.clientY === y)) { x = p.clientX; y = p.clientY; return; } }
    if (e.type === 'scroll' && scrollY < 4) return;
    fired = true;
    evs.forEach((n) => removeEventListener(n, go, true));
    waiting.splice(0).forEach((f) => f());
  };
  const arm = () => { evs.forEach((n) => addEventListener(n, go, { capture: true, passive: true })); if (scrollY > innerHeight * 0.5) go(new Event('scroll')); };
  if (document.readyState === 'complete') arm(); else addEventListener('load', arm, { once: true });
}

// ---------------------------------------------------------------- scrolling: the browser's own, plus a short glide for links within a page
const HANDS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
let ride = 0, landed: (() => void) | null = null;
export const jump = (y: number) => scrollTo({ top: y, behavior: 'instant' });
const limit = () => document.documentElement.scrollHeight - document.documentElement.clientHeight;
/** Where the page must stand for `el` to be at its place: its top, less its scroll-margin. */
export const placeOf = (el: Element) => Math.max(0, Math.min(limit(), el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)));
/** `arrive`: the target gets its focus. Not when a wheel or a finger took over, or a phone would open its keyboard for a form that is off the screen. */
function endRide(arrive = false) { cancelAnimationFrame(ride); ride = 0; const f = landed; landed = null; if (arrive) f?.(); }
/** Eases to a place that is measured again on every frame, so it lands exactly even if the page grows on the way. A hand on the wheel stops it. Further than three screens it fades across instead of racing past everything. */
export async function glide(to: () => number, done?: () => void, ground: Ground = 'light') {
  endRide();
  let from = scrollY, far = Math.abs(to() - from);
  if (far < 2 || !motionOk()) { jump(to()); done?.(); return; }
  landed = done ?? null;
  if (far > innerHeight * 3) {
    const mine = (ride = requestAnimationFrame(() => {}));
    await fadeOut(ground);
    if (ride !== mine) { fadeIn(); return; }
    far = Math.sign(to() - scrollY) * innerHeight * 0.25; from = to() - far; far = Math.abs(far);
    jump(from); fadeIn(); frameNow();
  }
  const t0 = performance.now(), ms = Math.min(900, 420 + far * 0.4), soft = far <= innerHeight * 0.25;
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - t0) / ms)), e = soft ? 1 - (1 - t) ** 3 : t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    jump(from + (to() - from) * e);
    if (t < 1) ride = requestAnimationFrame(step); else endRide(true);
  };
  ride = requestAnimationFrame(step);
}
export const scrollToY = (y: number, smooth = false) => { if (smooth) glide(() => y); else { endRide(); jump(y); } };
export const scrollToEl = (el: Element, smooth = false) => { if (smooth) glide(() => placeOf(el)); else { endRide(); jump(placeOf(el)); } };

let letGo = () => {};
/** Where hold() put the page last. The header takes no such move for a visitor scrolling. */
export const held = { y: -1 };
/** Keeps the page at a place while late content settles (pictures, islands, prices): until a hand moves it, or 3 s. */
export function hold(to: () => number) {
  letGo(); endRide();
  const end = performance.now() + 3000;
  let id = 0, was = -1, height = 0;
  const stop = () => { cancelAnimationFrame(id); HANDS.forEach((e) => removeEventListener(e, stop)); letGo = () => {}; };
  const step = () => {
    const want = Math.min(limit(), to()), h = document.documentElement.scrollHeight;
    if (Math.abs(want - was) > 0.5 || h !== height) { was = want; height = h; if (Math.abs(scrollY - want) > 0.5) jump(want); held.y = scrollY; } else if (Math.abs(scrollY - want) > 2) { stop(); return; }
    if (performance.now() < end) id = requestAnimationFrame(step); else stop();
  };
  letGo = stop;
  HANDS.forEach((e) => addEventListener(e, stop, { passive: true }));
  step();
}
/** Before a navigation moves the page itself. */
export const release = () => { letGo(); endRide(); };

const locks = new Set<string>();
/** The page behind a menu or a dialog stands still. */
export function pauseScroll(on: boolean, who = 'box') { if (on) locks.add(who); else locks.delete(who); document.documentElement.classList.toggle('is-locked', locks.size > 0); }

// ---------------------------------------------------------------- page fades
let next: Ground | null = null, fades = 0;
/** While a page fades out: the ground of the one that follows. The header changes over together with the page. */
export const coming = () => next;
const parts = () => [...document.querySelectorAll<HTMLElement>('main, footer.foot')];
const faded = (el: HTMLElement) => { const o = +getComputedStyle(el).opacity; el.getAnimations().forEach((a) => { if (a.id === 'page') a.cancel(); }); return o; };
/** 140 ms, from wherever it stands. The page behind takes the color of the ground that comes next, so a night page never blinks white on its way to another. */
export function fadeOut(ground: Ground) {
  const me = ++fades;
  document.documentElement.dataset.room = next = ground;
  frame();
  return Promise.all(parts().map((el) => { const o = faded(el); return el.animate([{ opacity: o }, { opacity: 0 }], { duration: 140 * o, fill: 'forwards', id: 'page' }).finished.catch(() => {}); })).then(() => { if (me === fades) next = null; frame(); });
}
export function fadeIn(from?: number) {
  const all = parts().map((el) => { const o = from ?? faded(el); if (from !== undefined) faded(el); return el.animate([{ opacity: o }, { opacity: 1 }], { duration: 240 * (1 - o), easing: 'ease-out', id: 'page' }).finished; });
  Promise.all(all).then(() => { delete document.documentElement.dataset.room; }, () => {});
}
export function noFade() { parts().forEach(faded); delete document.documentElement.dataset.room; }

// ---------------------------------------------------------------- the reveal
const SHOW = '[data-reveal], .pub-card, .pub-post__img';
let disarm = () => {};
/** Pictures, tiles and cards that are still below the screen rise as they come in, once. Call it after the page stands at its scroll position: whatever can be seen then, or lies above, is left alone.
 *  Content that arrives later goes by the same rule. The hidden state is an attribute set here, so nothing is ever hidden without this code running. */
export function arm() {
  disarm();
  const root = document.querySelector('main');
  if (!root || !motionOk()) return;
  // The huge top margin makes everything above count as reached, also after a jump.
  const io = new IntersectionObserver((es) => {
    let n = 0;
    for (const e of es) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      io.unobserve(el);
      if (el.dataset.low === undefined) continue;
      delete el.dataset.low;
      if (e.boundingClientRect.bottom > 0) el.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: Math.min(n++, 3) * 60, easing: SLIDE, fill: 'backwards', id: 'reveal' });
    }
  }, { rootMargin: '99999px 0px -8% 0px' });
  const known = new WeakSet<Element>();
  const look = () => root.querySelectorAll<HTMLElement>(SHOW).forEach((el) => {
    if (known.has(el)) return;
    known.add(el);
    if (el.getBoundingClientRect().top < innerHeight || el.parentElement!.closest('[data-low]')) return;
    el.dataset.low = ''; io.observe(el);
  });
  look();
  const late = new MutationObserver(look);
  late.observe(root, { childList: true, subtree: true });
  // The keyboard gets there first: what takes the focus stands at full strength at once, never a ring around something still fading in.
  const focus = (e: FocusEvent) => {
    for (let el = (e.target as Element).closest?.<HTMLElement>(SHOW) ?? null; el; el = el.parentElement?.closest<HTMLElement>(SHOW) ?? null) {
      if (el.dataset.low !== undefined) { io.unobserve(el); delete el.dataset.low; }
      el.getAnimations().forEach((a) => { if (a.id === 'reveal') a.finish(); });
    }
  };
  root.addEventListener('focusin', focus);
  disarm = () => { io.disconnect(); late.disconnect(); root.removeEventListener('focusin', focus); disarm = () => {}; };
}
/** Everything inside `root` at once, without the rise: for a filter or a tab that brings its own entrance. */
export const showAll = (root: ParentNode) => root.querySelectorAll<HTMLElement>('[data-low]').forEach((e) => { delete e.dataset.low; });

// ---------------------------------------------------------------- start
let started = false;
export function startMotion() {
  if (started) return;
  started = true;
  watchInput();
  HANDS.slice(0, 3).forEach((e) => addEventListener(e, () => { if (ride) endRide(e === 'keydown'); }, { passive: true }));
  addEventListener('scroll', frame, { passive: true });
  addEventListener('resize', frame);
  document.addEventListener('focusin', frame); document.addEventListener('focusout', frame);
  new ResizeObserver(frame).observe(document.body);
}
