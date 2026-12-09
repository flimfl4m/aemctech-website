import { StrictMode, useEffect, useState } from 'react';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { arm, frameNow, startMotion } from '../motion/core';
import { startRouter, type View } from './router';

export function App({ initial }: { initial: View }) {
  const [view, setView] = useState(initial);
  useEffect(() => {
    startMotion();
    startRouter(initial, setView);
    arm();
    document.documentElement.classList.remove('deep');
    frameNow();
    // Keyboard focus never lands under the header.
    const focus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!t.matches?.(':focus-visible') || t.closest('.head, .menu, .dock, dialog')) return;
      const r = t.getBoundingClientRect();
      if (r.top < 90 && r.top > -r.height && r.height < innerHeight / 2 && scrollY > 0) scrollBy({ top: r.top - 110, behavior: 'instant' });
    };
    document.addEventListener('focusin', focus);
    // Paper does not scroll: while printing, the home film lies flat, as it does without motion.
    const html = document.documentElement;
    let staged = false;
    const flat = () => { staged = html.classList.contains('stage'); html.classList.remove('stage'); };
    const back = () => { if (staged) html.classList.add('stage'); };
    addEventListener('beforeprint', flat); addEventListener('afterprint', back);
    html.dataset.app = 'live';
    return () => { document.removeEventListener('focusin', focus); removeEventListener('beforeprint', flat); removeEventListener('afterprint', back); };
  }, [initial]);
  const { Page } = view;
  return (
    <StrictMode>
      <a className="skip" href="#main">Skip to content</a>
      <Header path={view.path} ground={view.ground} />
      <main id="main" tabIndex={-1} key={view.path}><Page data={view.data} path={view.path} /></main>
      <Footer />
      <div id="live" className="sr-only" aria-live="polite" />
    </StrictMode>
  );
}
