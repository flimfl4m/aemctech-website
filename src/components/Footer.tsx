import { useEffect, useRef } from 'react';
import { LINES, NAV, NOTES } from '../content/nav';
import { SITE } from '../content/site';
import { LEGAL } from '../content/legal';
import { Chevron, Social } from './Icons';
import { Logo } from './Logo';
import { NewsletterForm } from './Forms';

export const SocialLinks = () => <ul className="social" aria-label="Social media">{SITE.social.map((s) => <li key={s.name}><a href={s.href} rel="noopener" aria-label={`AEMC Technologies on ${s.name}`}><Social name={s.icon} /></a></li>)}</ul>;

const GROUPS = [
  ['Quick links', NAV.map((n) => [n.path, n.name])],
  ['Product lines', LINES.map((l) => [`/products/#${l.slug}`, l.name])],
  ['How it works', NOTES.map((n) => [n.path, n.name])],
] as const;

export function Footer() {
  const top = useRef<HTMLDivElement>(null);
  // Closed on a phone, plain lists from 48rem. CSS already shows them there; `open` tells a screen reader the same.
  useEffect(() => {
    const wide = matchMedia('(min-width: 48rem)');
    const fit = () => top.current!.querySelectorAll('details').forEach((d) => { d.open = wide.matches; (d.firstElementChild as HTMLElement).tabIndex = wide.matches ? -1 : 0; });
    fit();
    wide.addEventListener('change', fit);
    return () => wide.removeEventListener('change', fit);
  }, []);
  return (
    <footer className="foot" data-ground="night">
      <div className="wrap">
        <div className="foot__top" ref={top}>
          <div className="foot__who">
            <a className="foot__logo" href="/" aria-label="AEMC Technologies, home page"><Logo reversed /></a>
            <address><a href={SITE.tel}>{SITE.phone}</a><a href={`mailto:${SITE.email}`}>{SITE.email}</a><a href={SITE.maps} rel="noopener">{SITE.address}</a></address>
            <SocialLinks />
          </div>
          {GROUPS.map(([name, links]) => <details key={name} className="foot__g"><summary><h2>{name}</h2><Chevron /></summary><ul aria-label={name}>{links.map(([href, text]) => <li key={href}><a href={href}>{text}</a></li>)}</ul></details>)}
          <div className="foot__news"><h2>Newsletter</h2><NewsletterForm /></div>
        </div>
        <div className="foot__end"><p>© {__BUILD_YEAR__} AEMC Technologies. All Rights Reserved</p>{LEGAL.length > 0 && <ul>{LEGAL.map((l) => <li key={l.path}><a href={l.path}>{l.name}</a></li>)}</ul>}</div>
      </div>
    </footer>
  );
}
