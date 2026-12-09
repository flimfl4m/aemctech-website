// Development only.
import { Schematic, type AnyKind } from '../schematics/Schematic';
export const head = () => ({ title: 'Styleguide', description: '', path: '/styleguide/', noindex: true });
export default function Styleguide() { return <div className="wrap page-hero"><h1>Build 12 µm</h1><h2>Heading two</h2><h3>Heading three</h3><p className="lead">Lead text</p><div className="btns my-6"><a className="btn btn--primary" href="/">Primary</a><a className="btn" href="/">Second</a></div>{(['thermal-core', 'monocular', 'oled', 'flcos', 'soc', 'components', 'software'] as AnyKind[]).map((k) => <div key={k} className="on-blueprint p-6 my-6"><Schematic kind={k} /></div>)}</div>; }
