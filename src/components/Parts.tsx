// What PHP puts into published pages so that they are complete before React arrives, and without it: the build renders each of these once and
// saves it as private/templates/part-<name>.html (scripts/prerender.mjs); Render::part() prints it. %%…%% is filled in by PHP.
import type { ReactElement } from 'react';
import layers from '../core/layers.json';
import line800 from '../assets/img/core/line-800.avif';
import line1200 from '../assets/img/core/line-1200.avif';
import line1800 from '../assets/img/core/line-1800.avif';
import line800w from '../assets/img/core/line-800.webp';
import line1200w from '../assets/img/core/line-1200.webp';
import line1800w from '../assets/img/core/line-1800.webp';
import heat800 from '../assets/img/core/line-heat-800.avif';
import heat1200 from '../assets/img/core/line-heat-1200.avif';
import heat1800 from '../assets/img/core/line-heat-1800.avif';
import heat800w from '../assets/img/core/line-heat-800.webp';
import heat1200w from '../assets/img/core/line-heat-1200.webp';
import heat1800w from '../assets/img/core/line-heat-1800.webp';
import { fhd120, mini640, type Part } from '../assets/img/parts';
import type { Rows } from '../schematics/labels';
import { Schematic } from '../schematics/Schematic';
import { Buy } from './Buy';
import { EnquiryForm } from './Forms';

const NAME = '%%NAME%%', KEYS = ['detector', 'pixel_pitch', 'spectral_range', 'lens', 'resolution', 'display_size', 'pixel_arrangement', 'interface', 'eye_relief', 'display', 'power', 'connectivity', 'dimensions', 'weight'];
/** The drawing shows one side of a pixel, the label both. */
const ROWS: Rows = { ...Object.fromEntries(KEYS.map((k) => [k, `%%${k}%%`])), pixel_size: '%%pixel_side%% × %%pixel_rest%%' };
const BARE: Rows = Object.fromEntries(Object.entries(ROWS).filter(([k]) => k !== 'lens'));
const { w, h } = layers.stills.line;
const SIZES = '(min-width: 64rem) 56vw, 100vw';

const Picture = ({ p, sizes, eager }: { p: Part; sizes: string; eager?: boolean }) => <picture><source type="image/avif" srcSet={p.avif} sizes={sizes} /><img src={p.src} srcSet={p.webp} sizes={sizes} width={p.width} height={p.height} alt="" loading={eager ? undefined : 'lazy'} decoding="async" /></picture>;
const CORE: Part = { avif: `${line800} 800w, ${line1200} 1200w, ${line1800} 1800w`, webp: `${line800w} 800w, ${line1200w} 1200w, ${line1800w} 1800w`, src: line800w, width: w, height: h };
const HEAT: Part = { avif: `${heat800} 800w, ${heat1200} 1200w, ${heat1800} 1800w`, webp: `${heat800w} 800w, ${heat1200w} 1200w, ${heat1800w} 1800w`, src: heat800w, width: w, height: h };

const draw = (kind: 'thermal-core' | 'monocular' | 'oled' | 'flcos' | 'soc', rows = ROWS) => <Schematic kind={kind} rows={rows} title={NAME} three={kind === 'thermal-core'} />;
export const PARTS: Record<string, ReactElement> = {
  'thermal-core': draw('thermal-core'), 'thermal-core-bare': draw('thermal-core', BARE), monocular: draw('monocular'), oled: draw('oled'), flcos: draw('flcos'), soc: draw('soc'),
  buy: <Buy slug="" name={NAME} />,
  quote: <EnquiryForm product={{ slug: '', name: NAME }} />,
  // The stages that open a line, named after its drawing.
  'line-thermal-core': <div className="pub-opener__art finder" data-finder=""><Picture p={CORE} sizes={SIZES} eager /><div className="finder__win"><div className="finder__in"><Picture p={HEAT} sizes={SIZES} eager /></div><span>Illustrative palette</span></div></div>,
  'line-monocular': <div className="pub-opener__art"><Picture p={mini640} sizes="(min-width: 64rem) 46vw, 88vw" /></div>,
  'line-oled': <div className="pub-opener__art"><Picture p={fhd120} sizes="(min-width: 64rem) 36vw, 70vw" /></div>,
};
