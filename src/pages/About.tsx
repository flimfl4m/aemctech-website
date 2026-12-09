import closed800 from '../assets/img/core/closed-800.avif';
import closed1200 from '../assets/img/core/closed-1200.avif';
import closed1800 from '../assets/img/core/closed-1800.avif';
import closed800w from '../assets/img/core/closed-800.webp';
import closed1200w from '../assets/img/core/closed-1200.webp';
import day800 from '../assets/img/core/day-800.avif';
import day1600 from '../assets/img/core/day-1600.avif';
import day800w from '../assets/img/core/day-800.webp';
import day1200w from '../assets/img/core/day-1200.webp';
import { Closing } from '../components/Bits';
import { ABOUT } from '../content/about';
import { OPEN } from '../core/space';
import { CoreScene, type Shot } from '../schematics/CoreScene';
import { useReading } from '../schematics/pose';

const SIZES = '(min-width: 64rem) 56vw, 100vw', SET = `${closed800} 800w, ${closed1200} 1200w, ${closed1800} 1800w`;
export const ground = 'night' as const;
export const head = () => ({ title: 'About Us | AEMC Technologies', description: 'Since 2004 AEMC Technologies has been applying innovation in many areas of technology: design, delivery, business and product.', path: '/about-us/', preload: `<link rel="preload" as="image" type="image/avif" imagesrcset="${SET}" imagesizes="${SIZES}" fetchpriority="high">` });

/** The device comes together while the sentences are read: first the boards in their housing, then the frame with the shutter, at last the lens. */
const SHOTS: (Shot | null)[] = [null, null, { out: { ...OPEN, rear: -6, board: 0, shell: -8, detector: 9 }, at: 26, mm: 38, wide: 83 }, { out: { lens: 25, frame: 9 }, at: 19.4, mm: 34, wide: 62 }, { out: 0, at: 4.8, mm: 33.5, wide: 38 }];

export default function About() {
  const [first, ...lines] = ABOUT.lines, [ref, now] = useReading('.say li');
  return (
    <>
      <section className="about-top night" data-ground="night">
        <picture className="about-top__pic"><source type="image/avif" srcSet={SET} sizes={SIZES} /><img src={closed800w} srcSet={`${closed800w} 800w, ${closed1200w} 1200w`} sizes={SIZES} width="1800" height="1454" alt="A thermal core by AEMC Technologies" fetchPriority="high" /></picture>
        <div className="wrap about-top__in"><h1>{ABOUT.h1}</h1><p className="statement">{first}</p></div>
      </section>
      <section className="about-say" aria-label="Who we are"><div className="wrap duo duo--say" ref={ref}><div className="duo__art"><div className="duo__stage night stage-box"><CoreScene shots={SHOTS} now={now} /></div></div><ul className="say">{lines.map((l) => <li key={l} className="statement">{l}</li>)}</ul></div></section>
      <section className="sec about-ideas" aria-labelledby="ideas"><div className="wrap"><div className="sec-head"><h2 id="ideas">{ABOUT.ideasTitle}</h2></div><ul className="ideas">{ABOUT.ideas.map((x) => <li key={x.name}><h3>{x.name}</h3><p>{x.text}</p></li>)}</ul></div></section>
      <section className="since set" aria-label="Since 2004">
        <div className="wrap since__in"><p className="since__n">{ABOUT.since}</p><picture data-reveal><source type="image/avif" srcSet={`${day800} 800w, ${day1600} 1600w`} sizes="(min-width: 64rem) 52vw, 92vw" /><img src={day800w} srcSet={`${day800w} 800w, ${day1200w} 1200w`} sizes="(min-width: 64rem) 52vw, 92vw" width="1600" height="1056" alt="" loading="lazy" /></picture><figure><blockquote className="lead">{ABOUT.quote}</blockquote><figcaption>{ABOUT.quoteSource}</figcaption></figure></div>
      </section>
      <Closing />
    </>
  );
}
