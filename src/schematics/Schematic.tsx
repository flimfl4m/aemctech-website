import { lazy, Suspense, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Cube, Play } from '../components/Icons';
import { motionOk, onFirstInput } from '../motion/core';
import { CoreParts, corePoints, type CoreHandle } from './CoreParts';
import { flcos, MODULE_SIZE, moduleWidth } from './Flcos';
import type { Drawing, Mark, Pose } from './kit';
import { labelsFor, type Kind, type Rows } from './labels';
import { LENS_SIZE, oled } from './Oled';
import { useExplode, useHover, useLive, usePose } from './pose';
import { monocular } from './Scope';
import { components, software } from './Small';
import { SOC_LABELS, SOC_STEP, SocDiagram, SocMini } from './Soc';

const load3D = () => import('../components/Core3D'), Core3D = lazy(load3D);
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export type AnyKind = Kind | 'components' | 'software';
const NONE: Pose = {};
const DRAWINGS: Partial<Record<AnyKind, Drawing>> = { monocular, oled, flcos, components, software };
const NAMES: Record<AnyKind, string> = { 'thermal-core': 'thermal core', monocular: 'thermal scope', oled: 'oLED display', flcos: 'FLCOS display', soc: 'ERG1045 processor', components: 'components', software: 'software' };

export interface SchematicProps {
  kind: AnyKind; rows?: Rows;
  /** full: numbers, list and slider; head: slider only; card: a still drawing for a tile; step: driven by a technology note */ mode?: 'full' | 'head' | 'card' | 'step';
  step?: string; title?: string; extra?: ReactNode; /** offer the thermal core in 3D */ three?: boolean;
  /** card: opens once as it comes in, then runs its signal while it is on screen */ live?: boolean;
}

const Pause = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M6 4.500h4.500v15H6zM13.500 4.500H18v15h-4.500z" /></svg>;
const Again = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M5.200 8.500A8 8 0 1 1 4 12.500M5 3.500v5.200h5.200" /></svg>;

/** The numbers on a drawing: real text at its own size, with a fine line to the part. */
function Marks({ list, w, h, on, show, names }: { list: Mark[]; w: number; h: number; on: number; show: number; /** names instead of numbers */ names?: { id: string; name: string }[] }) {
  if (show <= 0) return null;
  if (!names) list = list.map((m) => ({ ...m, b: m.f ?? m.b }));
  return (
    <div className={`marks${names ? ' marks--names' : ''}`} style={{ opacity: show }} aria-hidden="true">
      <svg viewBox={`0 0 ${w} ${h}`}>{list.map((m) => <g key={m.n} className={on === m.n ? 'is-on' : undefined}><path d={`M${m.to}L${m.b}`} /><circle cx={m.to[0]} cy={m.to[1]} r="5" /></g>)}</svg>
      {list.map((m) => <i key={m.n} data-part={m.n} data-side={names && Math.abs(m.b[0] - m.to[0]) > 30 ? (m.b[0] > m.to[0] ? 'r' : 'l') : names && (m.b[1] > m.to[1] ? 'b' : 't')} className={on === m.n ? 'is-on' : undefined} style={{ left: `${(m.b[0] / w) * 100}%`, top: `${(m.b[1] / h) * 100}%` }}>{names ? names.find((l) => l.id === String(m.n))?.name : m.n}</i>)}
    </div>
  );
}
/** The core's numbers: above the odd parts, below the even ones. */
const coreMarks = (k: number): Mark[] => corePoints(k).map(([x, y], i) => ({ n: i + 1, to: [x, y], b: i % 2 ? [x + 16, Math.min(572, y + 78)] : [x - 16, Math.max(28, y - 78)] }));

export function Schematic({ kind, rows, mode = 'full', step = '', title = NAMES[kind], extra, three = false, live }: SchematicProps) {
  const { k, to, busy, stop, again } = useExplode(1), [set, setSet] = useState(0), [still] = useState(() => typeof window !== 'undefined' && !motionOk());
  const [on, setOn] = useState(''), by = useRef('');
  const [volt, setVolt] = useState(false);
  const root = useRef<HTMLElement>(null), core = useRef<CoreHandle>(null), id = `s${useId().replace(/\W/g, '')}`, at = useLive(root, mode === 'card' && live);
  // The 3D view lies over the drawing: fetched and drawn unseen (wait), faded in (on), turned back and faded out (bye), gone (off).
  const [gl, setGl] = useState<'off' | 'wait' | 'on' | 'bye' | 'none'>('off');
  useEffect(() => { if (gl !== 'bye') return; const t = setTimeout(() => setGl('off'), 900); return () => clearTimeout(t); }, [gl]);
  const d = DRAWINGS[kind], q = usePose(d?.pose?.(step) ?? NONE, 1), soc = kind === 'soc', full = mode === 'full', moves = !soc && kind !== 'software' && (full || mode === 'head');
  const labels = useMemo(() => (soc ? SOC_LABELS : kind === 'components' || kind === 'software' ? [] : labelsFor(kind, rows).map((l) => ({ id: String(l.n), name: l.name, text: l.text }))), [kind, rows, soc]);
  const light = (n: string, how: string) => { by.current = n ? how : ''; setOn(n); };
  const hover = useHover((n) => { if (by.current !== 'key' || n) light(n, 'mouse'); }), real = useRef(false);

  // Below the screen it is closed at once, unseen, so it is already assembled when it comes into view; as its top comes in it opens, in a second. On screen at load it stays as it is.
  useIso(() => {
    const el = root.current!;
    if (!moves || !motionOk() || el.getBoundingClientRect().top <= innerHeight) return;
    to(0, 0); setSet((n) => n + 1);
    let dead = false;
    const play = new IntersectionObserver((es) => { if (!es.at(-1)!.isIntersecting) return; play.disconnect(); (core.current?.ready() ?? Promise.resolve()).then(() => { if (!dead) to(1, 1.15); }); }, { rootMargin: '0px 0px -9% 0px' });
    // The layers of the core are fetched a screen ahead, once somebody is really there.
    const near = new IntersectionObserver((es) => { if (es.at(-1)!.isIntersecting) { near.disconnect(); core.current?.ready(); } }, { rootMargin: '0px 0px 100% 0px' });
    play.observe(el); onFirstInput(() => { if (!dead) near.observe(el); });
    return () => { dead = true; play.disconnect(); near.disconnect(); };
  }, [moves, to]);
  // A live tile: closed while it waits out of sight, open from then on.
  useEffect(() => { if (at === 'wait') to(0, 0); else if (at === 'on') to(1, 1.3); }, [at, to]);
  useEffect(() => { by.current = ''; setOn(''); }, [step]);

  const pressPlay = () => { if (busy) stop(); else if (k < 0.99) to(1, 1.6); else if (still) to(0, 0); else again(); };
  const n = +on || 0, w = d?.w ?? 1000, h = d?.h ?? 600, marks = (full || mode === 'step') && gl !== 'on' && !soc, shown = Math.max(0, (k - 0.75) * 4);
  const size = kind === 'oled' ? rows?.pixel_size?.split(' × ')[0] : kind === 'flcos' && moduleWidth(rows) ? `${moduleWidth(rows)} mm` : '', place = kind === 'oled' ? LENS_SIZE : MODULE_SIZE;
  const closed = gl === 'off' || gl === 'none';

  return (
    <figure ref={root} className={`sch sch--${kind} sch--${mode}${on ? ' has-on' : ''}${closed ? '' : ' has-3d'}${gl === 'on' ? ' is-3d' : ''}`} data-step={step || undefined} data-k={k.toFixed(2)} data-live={mode === 'card' ? at : undefined} onPointerMoveCapture={(e) => { if (kind === 'thermal-core') real.current = hover.real(e); }} onPointerMove={(e) => { if (full && !(e.target as Element).closest('.core-parts')) hover.onPointerMove(e); }} onPointerLeave={hover.onPointerLeave}>
      <div className="sch__stage">
        {kind === 'thermal-core' && <div className="sch__sheet"><CoreParts key={set} k={k} ghost={!!rows && !rows.lens} on={n} setOn={full && closed ? (p) => { if (real.current || !p) hover.hold(p ? String(p) : ''); } : undefined} handle={core}>{!closed && <Suspense fallback={null}><Core3D k={k} ghost={!!rows && !rows.lens} on={gl === 'on'} onReady={() => setGl((g) => (g === 'wait' ? 'on' : g))} onFail={() => setGl('none')} /></Suspense>}</CoreParts>{marks && <Marks list={coreMarks(k)} w={1000} h={600} on={n} show={shown} />}</div>}
        {soc && (mode === 'card' ? <SocMini /> : <><SocDiagram on={on || SOC_STEP[step] || ''} />{mode === 'step' && <SocMini on={SOC_STEP[step]} />}</>)}
        {d && (
          <div className="sch__sheet">
            <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true"><d.View k={k} rows={rows} step={step} volt={volt} id={id} on={n} q={q} /></svg>
            {marks && <Marks list={d.marks(k, rows, q).filter((m) => labels.some((l) => l.id === String(m.n)))} w={w} h={h} on={n} show={shown} names={full ? undefined : labels} />}
            {size && mode !== 'card' && <span className="tag-l tag-l--size" style={{ left: `${(place[0] / w) * 100}%`, top: `${(place[1] / h) * 100}%` }}>{size}</span>}
          </div>
        )}
        {moves && (
          <div className="sch__bar js-only">
            <button type="button" className="sch__play" onClick={pressPlay} aria-label={`${busy ? 'Pause' : k < 0.99 ? 'Play' : still ? 'Assemble' : 'Replay'}: ${title}`}>{busy ? <Pause /> : k < 0.99 ? <Play /> : <Again />}</button>
            <label className="sch__ctl"><span aria-hidden="true">Assembled</span><input type="range" min={0} max={100} step={1} value={Math.round(k * 100)} style={{ '--k': k } as CSSProperties} aria-label={`Assembled to exploded: ${title}`} aria-valuetext={k < 0.05 ? 'Assembled' : k > 0.95 ? 'Exploded' : `${Math.round(k * 100)}% exploded`} onChange={(e) => to(+e.target.value / 100, 0)} /><span aria-hidden="true">Exploded</span></label>
            {kind === 'flcos' && <button type="button" className="sch__btn" aria-pressed={volt} onClick={() => setVolt(!volt)}>Voltage {volt ? 'on' : 'off'}</button>}
            {three && gl !== 'none' && <button type="button" className="sch__btn sch__3d" aria-busy={gl === 'wait'} aria-label={gl === 'on' ? 'Back to the drawing' : undefined} onPointerEnter={load3D} onFocus={load3D} onClick={() => setGl((g) => (g === 'off' ? 'wait' : g === 'bye' ? 'on' : g === 'on' ? 'bye' : g))}><Cube />{gl === 'on' ? 'Drawing' : 'View in 3D'}</button>}
            {extra}
          </div>
        )}
      </div>
      {full && labels.length > 0 && (
        <ol className="sch__labels">
          {labels.map((l) => (
            <li key={l.id} className={on === l.id ? 'is-on' : undefined}>
              <button type="button" data-part={l.id} aria-pressed={on === l.id} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) light(l.id, 'key'); }} onBlur={() => light('', '')} onClick={() => light(by.current === 'tap' && on === l.id ? '' : l.id, 'tap')}>{!soc && <i aria-hidden="true">{l.id}</i>}<span><b>{l.name}</b>{l.text && <em>{l.text}</em>}</span></button>
            </li>
          ))}
        </ol>
      )}
      {(full || mode === 'head') && <figcaption>{gl === 'on' ? 'Illustrative model. Drag to turn it.' : gl === 'none' ? '3D needs a newer browser.' : soc ? 'Functional block diagram' : 'Illustrative drawing'}</figcaption>}
    </figure>
  );
}
