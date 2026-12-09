import macro800 from '../assets/img/core/macro-800.avif';
import macro1600 from '../assets/img/core/macro-1600.avif';
import macro2000 from '../assets/img/core/macro-2000.avif';
import macro800w from '../assets/img/core/macro-800.webp';
import macro1600w from '../assets/img/core/macro-1600.webp';
import { Closing } from '../components/Bits';
import { ENGINEERING, type Sheet } from '../content/engineering';
import { SoftwareArt } from '../schematics/art';
import { CoreScene, type Shot } from '../schematics/CoreScene';
import { ConnectedArt, MobileArt } from '../schematics/engineering';
import { useReading } from '../schematics/pose';

const SIZES = '(min-width: 64rem) 68vw, 118vw', SET = `${macro800} 800w, ${macro1600} 1600w, ${macro2000} 2000w`;
export const ground = 'night' as const;
export const head = () => ({ title: 'Engineering | AEMC Technologies', description: 'Imaging device engineering, connected device engineering, mobile application design and software: what each discipline involves, part by part.', path: '/engineering/', preload: `<link rel="preload" as="image" type="image/avif" imagesrcset="${SET}" imagesizes="${SIZES}" fetchpriority="high">` });

/** What the core does while a point is read: the part it speaks of comes forward; integration puts them together; the finished device is seen in use. */
const SHOTS: (Shot | null)[] = [
  null,
  { out: { lens: 46, frame: 6 }, at: 60, mm: 29, wide: 30, lit: 'lens' },
  { out: { lens: 72, frame: 54, detector: 16, board: -24, rear: -40, shell: -60 }, at: 20.5, mm: 25, wide: 25, lit: 'detector' },
  { out: { lens: 84, frame: 66, detector: 44, board: 4, rear: -34, shell: -62 }, at: 5, mm: 25, wide: 25, lit: 'board' },
  { out: { lens: 92, frame: 74, detector: 54, board: 34, rear: -6, shell: -62 }, at: -9, mm: 25, wide: 25, lit: 'rear' },
  { out: { lens: 90, frame: 74, detector: 58, board: 42, rear: 30, shell: -14 }, at: -17, mm: 33, wide: 34, lit: 'shell' },
  { out: 0, mm: 36, wide: 37 },
  { out: 0, mm: 36, wide: 37, finder: true },
];

/** A sheet: its name and what it means, then the points beside a drawing that stays in view while they are read. */
function SheetSection({ s, i }: { s: Sheet; i: number }) {
  const [ref, now] = useReading('.pts li'), night = s.drawing === 'imaging';
  return (
    <section id={s.id} className={`eng${night ? ' night' : ''}`} data-ground={night ? 'night' : 'light'} aria-labelledby={`h-${s.id}`} tabIndex={-1}>
      <div className="wrap">
        <div className="eng__head"><h2 id={`h-${s.id}`}>{s.name}</h2><p className="lead">{s.intro}</p></div>
        {s.aspects.length > 0 ? (
          <div className={`duo${i % 2 ? ' duo--flip' : ''}`} ref={ref}>
            <div className="duo__art"><div className={night ? 'duo__stage' : 'duo__stage set stage-box'}>{night ? <CoreScene shots={SHOTS} now={now} /> : s.drawing === 'connected' ? <ConnectedArt now={now} /> : <MobileArt now={now} />}</div></div>
            <div className="duo__text"><h3 className="duo__lt">{s.listTitle}</h3><ol className="pts">{s.aspects.map((a, n) => <li key={a.name} className={now === n + 1 ? 'is-now' : undefined}><h4>{a.name}</h4><p>{a.text}</p></li>)}</ol><div className="duo__end"><p className="lead">{s.close}</p></div></div>
          </div>
        ) : <><div className="eng__wide set stage-box" data-reveal><SoftwareArt live /></div><p className="statement eng__say">{s.close}</p></>}
      </div>
    </section>
  );
}
export default function Engineering() {
  return (
    <>
      <section className="eng-top night" data-ground="night">
        <picture className="eng-top__pic"><source type="image/avif" srcSet={SET} sizes={SIZES} /><img src={macro800w} srcSet={`${macro800w} 800w, ${macro1600w} 1600w`} sizes={SIZES} width="2000" height="1544" alt="" fetchPriority="high" /></picture>
        <div className="wrap eng-top__in"><div><h1>{ENGINEERING.h1}</h1><p className="lead">{ENGINEERING.lead}</p></div><ul className="eng-top__go">{ENGINEERING.sheets.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.name}</a></li>)}</ul></div>
      </section>
      {ENGINEERING.sheets.map((s, i) => <SheetSection key={s.id} s={s} i={i} />)}
      <Closing />
    </>
  );
}
