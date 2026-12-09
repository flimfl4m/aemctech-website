import { useEffect, useMemo, useRef, useState } from 'react';
import { nb } from '../components/Bits';
import { Buy } from '../components/Buy';
import { passingFinder, warmCards } from '../components/finder';
import { EnquiryForm } from '../components/Forms';
import { Lightbox, Slot, useIslands, VideoFacade } from '../components/Islands';
import { motionOk } from '../motion/core';
import type { PageProps, ProductData } from '../lib/types';
import { rowsOf } from '../schematics/labels';
import { Schematic, type AnyKind } from '../schematics/Schematic';

export default function Product({ data: p }: PageProps<ProductData>) {
  const ref = useRef<HTMLDivElement>(null);
  const island = useIslands(ref, p.slug);
  const rows = useMemo(() => rowsOf(p.specs), [p.specs]);
  const [gl] = useState(() => typeof document !== 'undefined' && 'WebGL2RenderingContext' in window);
  useEffect(() => {
    const root = ref.current!, stage = root.querySelector<HTMLElement>('.pub-stage[data-heat]'), off = [warmCards(root), stage ? passingFinder(stage) : () => {}];
    // The wedges of the field of view are closed while they are below the screen and open once. The figures stand there from the start.
    const fov = root.querySelector('.pub-fov');
    if (fov && motionOk() && fov.getBoundingClientRect().top > innerHeight) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fov.classList.remove('is-shut'); } }, { rootMargin: '99999px 0px -30% 0px' });
      fov.classList.add('is-shut');
      io.observe(fov);
      off.push(() => io.disconnect());
    }
    return () => off.forEach((f) => f());
  }, [p.slug]);
  return (
    <div ref={ref}>
      <div className="p-top">
        <div className={`p-top__text ${p.size}`}>
          <div className="p-top__name">
            <p className="crumb"><a href={`/products/#${p.category.slug}`}>{p.category.name}</a></p>
            <h1 className="h1-product">{p.name}</h1>
            <p className="lead" suppressHydrationWarning>{nb(p.summary)}</p>
          </div>
          <Slot name="highlights" html={p.highlightsHtml} />
          <Slot name="buy" html={p.buyHtml} />
        </div>
        <Slot name="media" html={p.mediaHtml} className="p-top__media" />
      </div>
      <Slot name="details" html={p.detailsHtml} />
      {island('buy', () => <Buy slug={p.slug} name={p.name} />)}
      {p.images.length > 0 && <Lightbox images={p.images} root={ref} dark={p.category.schematic === 'oled'} />}
      {island('schematic', (el) => <Schematic kind={el.dataset.kind as AnyKind} rows={rows} title={p.name} three={el.dataset.kind === 'thermal-core' && gl} />)}
      {island('video', (el) => <VideoFacade url={el.dataset.url!} title={el.dataset.title!} />)}
      {island('quote', () => <EnquiryForm product={{ slug: p.slug, name: p.name }} />)}
    </div>
  );
}
