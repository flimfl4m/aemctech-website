import { Closing, Go, PageHead } from '../components/Bits';
import { MARKETS } from '../content/markets';
import { BusArt, FieldArt, XrayArt } from '../schematics/art';

export const head = () => ({ title: 'Markets | AEMC Technologies', description: 'Automotive and marine electronics, medical imaging devices, and connected hunting scopes: the markets AEMC Technologies engineers for.', path: '/markets/' });
const ART = { bus: <BusArt live />, xray: <XrayArt live />, field: <FieldArt live photo /> };
export default function Markets() {
  return (
    <>
      <PageHead title={MARKETS.h1} lead={MARKETS.lead} />
      <div className="wrap mkt-list">
        {MARKETS.items.map((m) => <section key={m.id} id={m.id} className={`market market--${m.drawing} stage-box ${m.drawing === 'bus' ? 'night' : 'set'}`} data-reveal aria-labelledby={`h-${m.id}`} tabIndex={-1}><div className="market__art">{ART[m.drawing]}</div><div className="market__text"><h2 id={`h-${m.id}`}>{m.name}</h2>{m.paras.map((p) => <p key={p}>{p.replace(/x-ray/g, 'x‑ray')}</p>)}{m.link && <Go href={m.link.href}>{m.link.text}</Go>}</div></section>)}
      </div>
      <Closing />
    </>
  );
}
