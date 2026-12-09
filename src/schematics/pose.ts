// What every drawing moves by: numbers on their way to a target, a look at whether it is on screen, and a hover that only counts when the mouse itself has moved.
import { useCallback, useEffect, useEffectEvent, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { motionOk, onFrame } from '../motion/core';
import { gsap } from '../motion/gsap';

/** A state of a drawing as plain numbers. A new target starts one move from wherever the numbers are; it always arrives. Under reduced motion it is there at once. */
export function usePose<T extends Record<string, number>>(target: T, duration = 0.9): T {
  const [now, setNow] = useState(target), live = useRef(target), running = useRef(false), key = JSON.stringify(target);
  useEffect(() => {
    const to = JSON.parse(key) as T, o = { ...live.current }, moving = running.current;
    if (Object.keys(to).every((n) => to[n] === o[n])) return;
    const show = () => { live.current = { ...o }; setNow(live.current); };
    if (!motionOk()) { Object.assign(o, to); show(); return; }
    // A new state in the middle of a move: go on from here without stopping first.
    running.current = true;
    const t = gsap.to(o, { ...to, duration, ease: moving ? 'power2.out' : 'power2.inOut', onUpdate: show, onComplete: () => { running.current = false; } });
    return () => { t.kill(); };
  }, [key, duration]);
  return now;
}

/** One number from 0 to 1, for a slider and a play button: to(value, seconds for the whole way). `busy` while it runs by itself. */
export function useExplode(start: number) {
  const k = useRef({ v: start });
  const [shown, setShown] = useState(start), [busy, setBusy] = useState(false);
  const to = useCallback((v: number, dur = 1.4) => {
    gsap.killTweensOf(k.current);
    if (!dur || !motionOk()) { k.current.v = v; setShown(v); setBusy(false); return; }
    setBusy(true);
    gsap.to(k.current, { v, duration: dur * Math.max(0.35, Math.abs(v - k.current.v)), ease: 'power2.out', onUpdate: () => setShown(k.current.v), onComplete: () => setBusy(false) });
  }, []);
  const stop = useCallback(() => { gsap.killTweensOf(k.current); setBusy(false); }, []);
  /** Closes and opens again, as one move. */
  const again = useCallback(() => { const o = k.current, onUpdate = () => setShown(o.v); gsap.killTweensOf(o); setBusy(true); gsap.to(o, { v: 0, duration: 0.8, ease: 'power2.inOut', onUpdate }); gsap.to(o, { v: 1, duration: 1.4, delay: 0.95, ease: 'power2.out', onUpdate, onComplete: () => setBusy(false) }); }, []);
  useEffect(() => { const o = k.current; return () => { gsap.killTweensOf(o); }; }, []);
  return { k: shown, to, busy, stop, again };
}

/** A drawing that is alive draws itself once as it comes in and then runs its signal while it is on screen.
 *  off: a finished, still drawing (no `live`, no script, reduced motion). wait: not drawn yet, still out of sight. on: drawn, signal running. idle: drawn, out of sight, signal at rest. */
export type Live = 'off' | 'wait' | 'on' | 'idle';
export function useLive(ref: RefObject<Element | null>, live: boolean | undefined): Live {
  const [at, setAt] = useState<Live>('off');
  const known = useRef(false);
  useEffect(() => {
    const first = !known.current; known.current = true;
    if (!live || !motionOk()) return;
    const el = ref.current!, r = el.getBoundingClientRect(), shown = r.width > 0 && r.top < innerHeight && r.bottom > 0;
    // Already on screen as the page opens: it only starts its signal. Switched on later (a tab, a list): it draws itself then, too.
    const arm = requestAnimationFrame(() => setAt(shown && first ? 'on' : 'wait'));
    const io = new IntersectionObserver((es) => { const e = es.at(-1)!; setAt((s) => (e.isIntersecting ? 'on' : s === 'on' || s === 'idle' ? 'idle' : 'wait')); }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    const go = setTimeout(() => io.observe(el), 60);
    return () => { cancelAnimationFrame(arm); clearTimeout(go); io.disconnect(); setAt('off'); };
  }, [ref, live]);
  return at;
}

/** The part under a mouse that really moves. The browser also reports a move when the page scrolls under a mouse at rest: the same place, so it does not count. Touch never lights anything. Scrolling lets go. */
export function useHover(set: (part: string) => void) {
  const last = useRef<[number, number]>([-99, -99]), seen = useRef<[Event | null, boolean]>([null, false]), held = useRef(false), clear = useEffectEvent(() => { if (held.current) { held.current = false; set(''); } });
  useEffect(() => { addEventListener('scroll', clear, { passive: true }); return () => removeEventListener('scroll', clear); }, []);
  /** True if the mouse has moved by at least 3 px since the last move that counted. Asked again about the same event (on its way down and on its way up), it gives the same answer. */
  const real = (e: PointerEvent) => {
    if (seen.current[0] === e.nativeEvent) return seen.current[1];
    const [x, y] = last.current, moved = e.pointerType === 'mouse' && Math.hypot(e.clientX - x, e.clientY - y) >= 3;
    if (moved) last.current = [e.clientX, e.clientY];
    seen.current = [e.nativeEvent, moved];
    return moved;
  };
  /** Lights a part for the mouse, or lets go of it. */
  const hold = (n: string) => { if (n || held.current) { held.current = !!n; set(n); } };
  return {
    real, hold,
    onPointerMove: (e: PointerEvent) => { if (real(e)) hold((e.target as Element).closest<HTMLElement>('[data-part]')?.dataset.part ?? ''); },
    onPointerLeave: (e: PointerEvent) => { if (e.pointerType === 'mouse') hold(''); },
  };
}

/** Which point is being read: the last one whose top has passed 45% of the screen's height. 0 before the first. The drawing beside it follows. */
export function useReading(selector: string) {
  const ref = useRef<HTMLDivElement>(null), [n, setN] = useState(0);
  useEffect(() => { const items = [...(ref.current?.querySelectorAll(selector) ?? [])]; return onFrame(() => { const line = innerHeight * 0.45; let last = 0; for (const el of items) { if (el.getBoundingClientRect().top > line) break; last++; } setN(last); }); }, [selector]);
  return [ref, n] as const;
}
