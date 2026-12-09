import { useEffect, useState } from 'react';
import { erg1045, fhd120 } from '../assets/img/parts';
import { Closing, Go } from '../components/Bits';
import { LINES } from '../content/nav';
import { NOTE_PAGES, type Note } from '../content/notes';
import { getCatalog } from '../lib/api';
import type { PageProps } from '../lib/types';
import { ModuleArt } from '../schematics/art';
import { useReading } from '../schematics/pose';
import { Schematic } from '../schematics/Schematic';
import { SocDiagram } from '../schematics/Soc';

const of = (path: string) => Object.values(NOTE_PAGES).find((n) => n.path === path)!;
export const ground = (path: string) => (of(path).kind === 'oled' ? 'night' as const : 'light' as const);
const PHOTO = { oled: fhd120, soc: erg1045, flcos: null }, SIZES = '(min-width: 64rem) 48vw, 88vw';
export const head = (path: string) => { const n = of(path), p = PHOTO[n.kind]; return { title: `${n.h1}: how they work | AEMC Technologies`, description: n.meta, path, preload: p ? `<link rel="preload" as="image" type="image/avif" imagesrcset="${p.avif}" imagesizes="${SIZES}" fetchpriority="high">` : undefined }; };

/** The line's products, in a space that is reserved while they come. Without the script, or without the catalog, a pointer to it instead. */
function LineRail({ slug }: { slug: string }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => { getCatalog().then((c) => setHtml(c.categories.find((x) => x.slug === slug)?.cardsHtml ?? ''), () => setHtml('')); }, [slug]);
  const none = <>See the <a className="link" href={`/products/#${slug}`}>product catalogue</a>.</>;
  return html === '' ? <p>{none}</p> : <><div className={`pub-grid note-rail note-rail--${slug} js-only`} aria-busy={html === null} dangerouslySetInnerHTML={{ __html: html ?? '' }} /><p className="no-js-only">{none}</p></>;
}
function Opener({ n, line }: { n: Note; line: (typeof LINES)[number] }) {
  const p = PHOTO[n.kind], cut = n.intro.indexOf('. ') + 1, dark = n.kind === 'oled';
  return (
    <>
      <section className={`note-top note-top--${n.kind} ${dark ? 'set-dark' : 'set'}`} data-ground={dark ? 'night' : 'light'}>
        <div className="wrap note-top__in">
          <div><p className="crumb"><a href={`/products/#${line.slug}`}>{line.name}</a></p><h1>{n.h1}</h1><p className="lead">{n.intro.slice(0, cut)}</p></div>
          {p ? <picture><source type="image/avif" srcSet={p.avif} sizes={SIZES} /><img className="cut" src={p.src} srcSet={p.webp} sizes={SIZES} width={p.width} height={p.height} alt={dark ? 'The FHD120 oLED microdisplay' : 'The ERG1045 processor'} fetchPriority="high" /></picture> : <ModuleArt />}
        </div>
      </section>
      <div className="wrap note-more"><p className="statement">{n.intro.slice(cut + 1)}</p></div>
    </>
  );
}

export default function NotePage({ path }: PageProps) {
  const n = of(path), line = LINES.find((l) => l.slug === n.line)!, [ref, now] = useReading('.pts li'), title = <><h2 id="points">{n.pointsTitle}</h2><p className="lead">{n.pointsIntro}</p></>;
  return (
    <>
      <Opener n={n} line={line} />
      <section data-ground="night" className={`note night note--${n.kind}`} aria-labelledby="points">
        <div className="wrap">
          {n.kind === 'soc' && <div className="sec-head sec-head--split">{title}</div>}
          <div className="duo" ref={ref}>
            <div className="duo__art"><div className="duo__stage"><Schematic kind={n.kind} rows={n.rows} mode="step" step={now ? n.points[now - 1].step : ''} />{n.stageNote && <p className="note__of">{n.stageNote}</p>}</div></div>
            <div className="duo__text">{n.kind !== 'soc' && <div className="note__head">{title}</div>}<ol className="pts">{n.points.map((p, i) => <li key={p.name} className={now === i + 1 ? 'is-now' : undefined}><h3>{p.name}</h3><p>{p.text}</p></li>)}</ol><div className="duo__end">{n.close.map((c) => <p key={c} className="lead">{c}</p>)}<a className="btn btn--primary" href="/contact-us/?topic=products#quote">Get A Quote</a></div></div>
          </div>
          {n.kind === 'soc' && <div className="sch note__all"><p className="note__of">{n.stageNote}</p><SocDiagram on="" /></div>}
        </div>
      </section>
      <section className="sec" aria-labelledby="rail"><div className="wrap"><div className="sec-head sec-head--row"><h2 id="rail">{line.name}</h2><Go href={`/products/#${line.slug}`}>All products</Go></div><LineRail slug={line.slug} /></div></section>
      <Closing />
    </>
  );
}
