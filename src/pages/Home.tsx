import { Go } from '../components/Bits';
import { HeatTrace } from '../components/Closing';
import { Film, FILM_PRELOAD } from '../components/Film';
import { EnquiryForm } from '../components/Forms';
import { Markets } from '../components/Markets';
import { News } from '../components/News';
import { Supply } from '../components/Supply';
import { HOME } from '../content/home';
import { SITE } from '../content/site';

export const ground = 'night' as const;
export const head = () => ({ title: 'AEMC Technologies | Build Your Tomorrow', description: 'AEMC Technologies engineers connected and imaging devices from idea to launch, and supplies thermal cores, microdisplays and media processors.', path: '/', image: '/og/home.jpg', preload: FILM_PRELOAD });
export default function Home() {
  return (
    <>
      <Film />
      <section className="sec state" aria-label="About AEMC Technologies"><div className="wrap"><p className="statement">{HOME.statement}</p><ul className="state__facts">{HOME.facts.map((f) => <li key={f}>{f}</li>)}</ul></div></section>
      <section className="sec sec--supply" aria-labelledby="supply"><div className="wrap"><div className="sec-head sec-head--split"><h2 id="supply">{HOME.supply.title}</h2><p className="lead">{HOME.supply.intro}</p></div><Supply /></div></section>
      <section className="markets night" data-ground="night" aria-labelledby="markets"><div className="wrap markets__in"><h2 id="markets">{HOME.markets.title}</h2><Markets /></div></section>
      <section className="sec" aria-labelledby="news"><div className="wrap"><div className="sec-head sec-head--row"><h2 id="news">{HOME.news.title}</h2><Go href="/news/">All news</Go></div><News /></div></section>
      <section className="start night night--end" id="quote" tabIndex={-1} data-ground="night" aria-labelledby="start"><HeatTrace /><div className="wrap start__in"><div className="start__text"><h2 id="start">{HOME.start.title}</h2><p className="lead">{HOME.start.text}</p><p className="start__tel num"><a href={SITE.tel}>{SITE.phone}</a></p></div><div className="sheet"><EnquiryForm /></div></div></section>
    </>
  );
}
