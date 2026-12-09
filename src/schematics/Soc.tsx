// The ERG1045's functional block diagram, rebuilt as real text so that it can be read, searched and reflowed on a phone. It is simply there; a block lights when it is spoken of.
import { Fragment } from 'react';
import { SOC } from './labels';

export const SOC_STEP: Record<string, string> = { cpu: 'cpu', ai: 'ai', video: 'video', security: 'security', interfaces: 'if', bus: 'bus', standards: 'video' };
/** Names and sentences for the list beside the diagram. */
export const SOC_LABELS = SOC.blocks.map((b) => ({ id: b.id as string, name: b.name as string, text: b.say as string }));
const cls = (base: string, id: string, on: string) => `soc__b ${base}${on === id ? ' is-on' : ''}`;
const Bus = ({ on }: { on: string }) => <div className={`soc__bus${on === 'bus' ? ' is-on' : ''}`}><span>{SOC.bus}</span><i /><i /></div>;

/** Long entries may break after a slash, nowhere else. */
const cut = (t: string) => t.split(/(?<=\/)/).map((s, i) => <Fragment key={i}>{i > 0 && <wbr />}{s}</Fragment>);

export function SocDiagram({ on }: { on: string }) {
  const block = (b: (typeof SOC.blocks)[number]) => (
    <li key={b.id} data-part={b.id} className={cls(`soc__b--${b.id}`, b.id, on)}>
      <b className="soc__h">{b.name}</b>
      <ul>{b.items.map((it, i) => <li key={i} className={it.length > 1 ? 'has' : undefined}>{it.length > 1 ? <><span>{cut(it[0])}</span><ul>{it.slice(1).map((x) => <li key={x}>{cut(x)}</li>)}</ul></> : cut(it[0])}</li>)}</ul>
    </li>
  );
  return (
    <div className={`soc${on ? ' has-one' : ''}`}>
      <div data-part="if" className={cls('soc__if', 'if', on)}><b className="soc__h">Interfaces</b><ul>{SOC.interfaces.map(([a, b]) => <li key={a + b}><span>{cut(a)}</span><i aria-hidden="true" /><span className="sr-only"> to </span><span>{cut(b)}</span></li>)}</ul></div>
      <ul className="soc__set">{SOC.blocks.slice(0, 3).map(block)}</ul>
      <Bus on={on} />
      <ul className="soc__set">{SOC.blocks.slice(3).map(block)}</ul>
    </div>
  );
}
/** The same plan by its names only: for a tile, and for the small stage a phone keeps in view. */
export function SocMini({ on = '' }: { on?: string }) {
  const b = (id: string, name: string) => <span key={id} className={cls('', id, on)}>{name}</span>;
  return <div className={`soc-mini${on ? ' has-one' : ''}`} aria-hidden="true">{b('if', 'Interfaces')}{SOC.blocks.slice(0, 3).map((x) => b(x.id, x.name))}<Bus on={on} />{SOC.blocks.slice(3).map((x) => b(x.id, x.name))}</div>;
}
