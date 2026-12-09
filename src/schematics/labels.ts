// Every label is a name plus a published fact. A product's own rows replace the fixed text; a missing row prints the name only.
export type Kind = 'thermal-core' | 'monocular' | 'oled' | 'flcos' | 'soc';
export type Rows = Record<string, string>;
export interface Label { n: number; name: string; text: string }
interface Def { name: string; fixed?: string; keys?: string[]; product?: string; only?: 'product'; ghost?: string }

export const CORE_LABELS: Def[] = [
  { name: 'LWIR optics', fixed: 'Kits with 9 mm, 19 mm, 35 mm and 50 mm lenses', keys: ['lens'], product: 'Lens', ghost: 'Lens: see the kits' }, // kit names
  { name: 'Built-in shutter with FFC', fixed: 'Non-uniformity correction', product: 'Built-in shutter with FFC' }, // TruVision 640 PRO description
  { name: 'LWIR detector', fixed: '640 × 480, 12 µm, LWIR 8 µm – 14 µm', keys: ['detector', 'pixel_pitch', 'spectral_range'], product: 'Detector' }, // 640 PRO description
  { name: 'Image pipeline', fixed: '1× to 8× continuous digital zoom, adjustable image orientation, full symbol overlay on every frame, AI SDK', product: 'Image pipeline' }, // 640 PRO description
  { name: 'Interfaces', fixed: 'USB 3.0, MIPI and CMOS video; control via UART, USB 2.0, I2C and SDIO', keys: ['interface'], product: 'Interfaces' }, // 640 PRO description
  { name: 'Housing', fixed: '21 × 21 × 19 mm with compact wings, 12.5 g', keys: ['dimensions', 'weight'], product: 'Housing' }, // 640 PRO description
];
const DEFS: Record<Kind, Def[]> = {
  'thermal-core': CORE_LABELS,
  monocular: [
    { name: 'Objective lens', keys: ['lens'] }, // Mini descriptions
    { name: 'Detector', fixed: 'LWIR detector, 12 µm pixel pitch', keys: ['detector'] }, // all six descriptions
    { name: 'Display', keys: ['display'] }, // Mini descriptions
    { name: 'Eyepiece', fixed: '20 mm eye relief', keys: ['eye_relief'] }, // all six
    { name: 'Power', fixed: '2× CR123A batteries', keys: ['power'] }, // "Package includes" in all six
    { name: 'Links', keys: ['connectivity'] }, // Mini descriptions
    { name: 'Housing', keys: ['dimensions', 'weight'] }, // all six
  ],
  oled: [
    { name: 'Display window', keys: ['display_size', 'resolution'] }, // characteristics tables
    { name: 'Pixel layer', fixed: 'Each pixel emits its own light' }, // oLED introduction
    { name: 'Backlight', fixed: 'None needed. LCD only' }, // "don't require a separate backlight layer like LCDs"
    { name: 'Drive layer', fixed: 'Light is emitted when an electric current is applied' }, // oLED introduction
    { name: 'Flex connector', keys: ['interface'] }, // characteristics tables, features lists
    { name: 'Pixels, close up', keys: ['pixel_arrangement', 'pixel_size'] }, // characteristics tables
  ],
  flcos: [
    { name: 'Light in, light out', fixed: 'Reflective technology' }, // FLCOS feature 1
    { name: 'Liquid crystal cells', fixed: 'Liquid crystal cells deposited on a silicon backplane' }, // feature 2
    { name: 'Reflective silicon surface', fixed: 'Each pixel is a liquid crystal cell on top of a reflective silicon surface' }, // feature 2
    { name: 'Voltage', fixed: 'Applying voltage modulates the polarization of light, controlling the amount of light that is reflected' }, // feature 2
    { name: 'Module', keys: ['resolution', 'dimensions', 'power'], only: 'product' }, // FL1401 description
    { name: 'Connector', fixed: 'Electrode, #1pin to #45pin', only: 'product' }, // printed on A2651
  ],
  soc: [],
};
const FIXED_ON_PRODUCT = new Set(['Pixel layer', 'Backlight', 'Drive layer', 'Light in, light out', 'Liquid crystal cells', 'Reflective silicon surface', 'Voltage', 'Connector']);

/** A figure and its unit never part at a line end. */
const keep = (l: Label): Label => ({ ...l, text: l.text.replace(/(\d) (?=(?:g|kg|mm|cm|µm|mW|Hz)(?![a-z]))/g, '$1\u00a0') });
export const labelsFor = (kind: Kind, rows?: Rows) => fill(kind, rows).map(keep);
function fill(kind: Kind, rows?: Rows): Label[] {
  return DEFS[kind].flatMap((d, i) => {
    if (!rows) return d.only ? [] : [{ n: i + 1, name: d.name, text: d.fixed ?? '' }];
    const text = (d.keys ?? []).map((k) => rows[k]).filter(Boolean).join(' · ');
    if (d.ghost && !text) return [{ n: i + 1, name: d.ghost, text: '' }];
    return [{ n: i + 1, name: d.product ?? d.name, text: text || (FIXED_ON_PRODUCT.has(d.name) ? d.fixed! : '') }];
  });
}
/** The keyed specification rows of a product, first one wins. */
export const rowsOf = (specs: { rows: { key?: string; value: string }[] }[]): Rows => {
  const out: Rows = {};
  for (const g of specs) for (const r of g.rows) if (r.key && !out[r.key]) out[r.key] = r.value;
  return out;
};

/** The ERG1045's functional block diagram, word for word from the image (A2669). `say` comes from the product's description. */
export const SOC = {
  interfaces: [['DDR4/DDR3/DDR3L/LPDDR3', 'DDRC'], ['EMMC', 'EMMC5.1'], ['NAND Flash, NOR Flash', 'QSPI'], ['SD card/WIFI', 'SD3.0/SDIO3.0 *3'], ['USB 3, DisplayPort Rx', 'USB3.0 /DP Rx Combo'], ['GB-Ethernet PHY', 'GMAC'], ['LVDS Screen', 'LVDS TX'], ['MIPI Sensor', 'MIPI CSI'], ['MIPI LCD', 'MIPI DSI x2'], ['DVP Sensor', 'DVP IN'], ['LCD', 'DVP OUT'], ['Audio Codec', 'I2S (master/slave)'], ['Mic/Speaker', 'Audio Codec']],
  blocks: [
    { id: 'cpu', name: 'CPU Subsystem', say: 'Four A53 cores at 1.8 GHz and a RISC-V core at 600 MHz.', items: [['4*A53@1.8GHz', '32KB/32KB L1 Cache', '512KB L2 Cache', 'NEON/FPU', 'Coresight'], ['NA900 RISC-V @600MHz']] },
    { id: 'ai', name: 'AI Subsystem', say: 'A dedicated Gen2 4-TOPS Neural Processing Unit (NPU) and a CEVA XM6 DSP.', items: [['CEVA DSP XM6 @ 1GHz'], ['NPU 4T eOPS']] },
    { id: 'vision', name: 'Vision Subsystem', say: '1280-resolution thermal imaging and 4K@30 low-light CMOS vision.', items: [['ISP', '4K@60fps rgb', '1080p@60fps IR', '3A/ Demosaic', '2D/ 3D-denoise', '3F/ 2F-Frame WDR', '6-Dof EIS', 'Rolling-shutter Correct', 'Mirror/Flip', 'Bad Pixel Correct', 'Tone Mapping'], ['Scaler'], ['IFC'], ['IVE'], ['MIPI CSI (in)'], ['DVP (in)'], ['MIPI DSI (out)'], ['DVP (out)']] },
    { id: 'video', name: 'Video Subsystem', say: 'The H.265/H.264 codec, JPEG and the display engines.', items: [['H.265/H.264 Codec', 'H.265:Main@L5.1 High tier', 'H.264:BP/MP/HP@L5.2'], ['JPEG'], ['GE2D'], ['GDC x3'], ['Display Engine x2']] },
    { id: 'security', name: 'Security Subsystem', say: 'A comprehensive hardware security subsystem (AES, DES, 3DES, RSA).', items: [['AES/DES/3DES'], ['TROOT'], ['RAS1024/2048/4096'], ['HASH'], ['TZC400'], ['4Kbit Efuse'], ['Registers/Timer/UART/WDT'], ['SPAcc'], ['TRNG_PKA']] },
    { id: 'peripheral', name: 'Peripheral', say: 'USB 3.2, CAN and multiple MIPI lanes connect the rest of the system.', items: [['RTC'], ['I2Cs * 6'], ['SPIs'], ['UARTs * 7'], ['PVT'], ['TS'], ['PWMs * 10'], ['SAR ADC'], ['GPIO * 128'], ['CAN FD']] },
  ],
  bus: 'NOC BUS (AMBA3.0/AMBA4.0)',
} as const;
