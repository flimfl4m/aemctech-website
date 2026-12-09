// The closing band: "Start a project" on night, joined to the footer. Where a pointer or finger passes, the wall stays warm for two seconds.
import { useEffect, useRef } from 'react';
import { SITE } from '../content/site';
import { motionOk } from '../motion/core';

/** The heat trace behind a night section: put it first in a `.night` element. Its code loads when the section comes on screen. */
export function HeatTrace() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!motionOk()) return;
    const c = ref.current!;
    let stop = () => {}, dead = false;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); import('../motion/heat').then((m) => { if (!dead) stop = m.heat(c); }, () => {}); } });
    io.observe(c);
    return () => { dead = true; io.disconnect(); stop(); };
  }, []);
  return <canvas ref={ref} className="heat" aria-hidden="true" />;
}

export const Closing = ({ title = 'Start a project', text = 'From ideation to reality: tell us about the device you want to build, or the part you need inside it.' }) => (
  <section className="closing night night--end" data-ground="night">
    <HeatTrace />
    <div className="wrap">
      <h2>{title}</h2>
      <div className="closing__r"><p className="lead">{text}</p><div className="btns"><a className="btn btn--primary" href="/contact-us/#quote">Get A Quote</a><a className="btn" href={SITE.tel}>{SITE.phone}</a></div></div>
    </div>
  </section>
);
