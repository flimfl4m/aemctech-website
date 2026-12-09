import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { markdown } from '../lib/markdown';
import { money } from '../lib/money';
import { rowsOf } from '../schematics/labels';
import { get, post, say, upload, type Res } from './api';
import { cents } from './cents';
import { ask, F, go, guard, move, Pick, published, slugify, T, Table, tell, Top, UpDown, useGet } from './ui';

const Schematic = lazy(() => import('../schematics/Schematic').then((m) => ({ default: m.Schematic })));
const KEYS: [string, string][] = [['', 'Not in the schematic'], ['detector', 'Detector'], ['pixel_pitch', 'Pixel pitch'], ['spectral_range', 'Spectral range'], ['lens', 'Lens'], ['resolution', 'Resolution'], ['pixel_size', 'Pixel size'], ['display_size', 'Display size'], ['pixel_arrangement', 'Pixel arrangement'], ['interface', 'Interface'], ['eye_relief', 'Eye relief'], ['display', 'Display'], ['power', 'Power'], ['connectivity', 'Connectivity'], ['dimensions', 'Dimensions'], ['weight', 'Weight']];
const TABS = ['Details', 'Price', 'Specifications', 'Media', 'Documents'];
const WHERE: Record<string, number> = { price_cents: 1, sale_price_cents: 1 };
const BLANK = { name: '', slug: '', sku: '', summary: '', description_md: '', category_id: '', highlights: [] as string[], specs: [] as any[], spec_tables: [] as any[], related: [] as number[], video_url: '', fov_h: '', fov_v: '', price: '', sale: '', online: false, status: 'draft', revision: 0, images: [] as any[], documents: [] as any[] };
type V = typeof BLANK;
const dollars = (c: number | null) => (c ? (c / 100).toFixed(2) : '');
const fromServer = (p: any): V => ({ ...BLANK, ...p, category_id: String(p.category_id), fov_h: p.fov_h === null ? '' : String(+p.fov_h), fov_v: p.fov_v === null ? '' : String(+p.fov_v), online: p.price_cents !== null, price: dollars(p.price_cents), sale: dollars(p.sale_price_cents) });

export function ProductEditor({ id }: { id: string }) {
  const isNew = id === 'new';
  const [pid, setPid] = useState(isNew ? 0 : +id);
  const [v, setV] = useState<V>(BLANK), [was, setWas] = useState<V>(BLANK), [err, setErr] = useState<Record<string, string>>({}), [tab, setTab] = useState(0), [busy, setBusy] = useState(false), [gone, setGone] = useState<Res | null>(null), [ready, setReady] = useState(isNew), [clash, setClash] = useState(false);
  const [cats] = useGet('categories.php'), [names] = useGet('products.php?names=1');
  const auto = useRef(isNew);
  const take = (p: any) => { const x = fromServer(p); setV(x); setWas(x); guard.dirty = false; setClash(false); setReady(true); };
  const load = (n: number) => get(`products.php?id=${n}`).then((r) => (r.ok ? take(r.product) : setGone(r)));
  useEffect(() => { if (!isNew) load(+id); return () => { guard.dirty = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const up = (o: Partial<V>) => { guard.dirty = true; setV((x) => ({ ...x, ...o })); };
  if (gone) return <><Top title="Not found" /><p className="card">{say(gone)}</p></>;
  if (!ready) return <Top title="Product" />;

  const line = cats?.rows?.find((c: any) => String(c.id) === v.category_id);
  const url = `/product/${v.slug}/`;
  const save = async (publish: boolean) => {
    const price = v.online ? cents(v.price) : null, sale = v.online && v.sale.trim() ? cents(v.sale) : null;
    if (Number.isNaN(price) || Number.isNaN(sale)) { setErr({ [Number.isNaN(price) ? 'price_cents' : 'sale_price_cents']: 'invalid' }); setTab(1); tell('Write the price as a number, such as 2,499.00.', true); return; }
    if (was.status === 'published' && v.slug !== was.slug && !(await ask('Change the web address?', `The page moves from /product/${was.slug}/ to ${url}. The old address will lead to the new one.`, 'Change it'))) return;
    setBusy(true);
    const r = await post('products.php', { action: 'save', id: pid, revision: v.revision, name: v.name, slug: v.slug, sku: v.sku, summary: v.summary, description_md: v.description_md, category_id: v.category_id, highlights: v.highlights, specs: v.specs, spec_tables: v.spec_tables, related: v.related, video_url: v.video_url, fov_h: v.fov_h, fov_v: v.fov_v, price_cents: price, sale_price_cents: sale, publish: publish ? 1 : 0 });
    setBusy(false);
    if (r.ok) { take(r.product); setErr({}); setPid(r.id); published(r, r.product.status === 'published' ? <>Live at <a href={`/product/${r.product.slug}/`} target="_blank" rel="noopener">/product/{r.product.slug}/</a></> : 'Draft saved.'); if (!pid) history.replaceState(null, '', `#/products/${r.id}`); return; }
    if (r.error === 'conflict') { setClash(true); return; }
    setErr(r.errors ?? {}); const first = Object.keys(r.errors ?? {})[0]; if (first) setTab(WHERE[first] ?? 0); tell(say(r), true);
  };
  const keys = (e: KeyboardEvent) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = (tab + d + TABS.length) % TABS.length; setTab(n); document.getElementById(`tab-${n}`)?.focus(); } };
  const media = (r: Res) => { if (r.ok) { setV((x) => ({ ...x, images: r.images, revision: r.revision })); } else tell(say(r), true); };

  return (
    <>
      <Top title={pid ? was.name : 'Add product'}><a className="b" href="#/products">All products</a>{was.status === 'published' && <a className="b" href={`/product/${was.slug}/`} target="_blank" rel="noopener">View</a>}<button type="button" className="b" disabled={busy} onClick={() => save(false)}>{v.status === 'published' ? 'Save changes' : 'Save draft'}</button>{v.status !== 'published' && <button type="button" className="b b--go" disabled={busy} onClick={() => save(true)}>Publish</button>}</Top>
      {clash && <div className="warn" role="alert"><p>Someone else changed this product while you were editing. Your changes are not saved.</p><button type="button" className="b" onClick={() => load(pid)}>Load their version</button></div>}
      <div className="tabs" role="tablist" aria-label="Product">{TABS.map((t, i) => <button key={t} id={`tab-${i}`} type="button" role="tab" aria-selected={tab === i} aria-controls="panel" tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)} onKeyDown={keys}>{t}</button>)}</div>
      <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="card">
        {tab === 0 && <>
          <div className="row"><F label="Name" error={err.name}><T v={v.name} on={(name) => up({ name, ...(auto.current ? { slug: slugify(name) } : {}) })} /></F><F label="Line" error={err.category_id}><Pick v={v.category_id} on={(category_id) => up({ category_id })} of={[['', 'Choose a line'], ...(cats?.rows ?? []).map((c: any) => [c.id, c.name])] as [string, string][]} /></F>
            <F label="Web address" hint={`aemctech.com${url}`} error={err.slug}><T v={v.slug} on={(slug) => { auto.current = false; up({ slug }); }} /></F><F label="SKU" error={err.sku}><T v={v.sku} on={(sku) => up({ sku })} /></F></div>
          <F label="Summary" hint={`${v.summary.length} of 200 characters. Shown on the card, under the name, and by search engines.`} error={err.summary}><textarea value={v.summary} maxLength={200} style={{ minHeight: '4.5rem' }} onChange={(e) => up({ summary: e.target.value })} /></F>
          <div className="cols"><F label="Description" hint="Blank line: new paragraph. ## Heading. - List item. **Bold**. [Link text](https://…)" error={err.description_md}><textarea rows={14} value={v.description_md} onChange={(e) => up({ description_md: e.target.value })} /></F><div><h2 className="prev-t">Preview</h2><div className="prev" dangerouslySetInnerHTML={{ __html: markdown(v.description_md, 'product') }} /></div></div>
          <fieldset><legend>Highlights</legend><p className="mono">Up to six short facts. The first three are on the card.</p><div className="row">{Array.from({ length: 6 }, (_, i) => <T key={i} aria-label={`Highlight ${i + 1}`} maxLength={60} v={v.highlights[i] ?? ''} on={(x) => { const h = Array.from({ length: 6 }, (_, j) => v.highlights[j] ?? ''); h[i] = x; up({ highlights: h }); }} style={{ marginTop: '0.5rem' }} />)}</div></fieldset>
          <fieldset style={{ marginBlock: '1rem' }}><legend>Related products</legend><div className="row">{Array.from({ length: 4 }, (_, i) => <Pick key={i} aria-label={`Related product ${i + 1}`} v={v.related[i] ?? ''} on={(x) => { const a = [...v.related]; if (x) a[i] = +x; else a.splice(i, 1); up({ related: a.filter(Boolean) }); }} of={[['', 'None'], ...(names?.rows ?? []).filter((p: any) => p.id !== pid).map((p: any) => [p.id, p.name])] as [string, string][]} style={{ marginTop: '0.5rem' }} />)}</div></fieldset>
          <F label="Video" hint="A YouTube or Vimeo address, or a file of this site (/files/video/…)." error={err.video_url}><T v={v.video_url} on={(video_url) => up({ video_url })} /></F>
          <div className="row"><F label="Field of view, horizontal (degrees)" error={err.fov_h}><T inputMode="decimal" v={v.fov_h} on={(fov_h) => up({ fov_h })} /></F><F label="Field of view, vertical (degrees)" error={err.fov_v}><T inputMode="decimal" v={v.fov_v} on={(fov_v) => up({ fov_v })} /></F></div>
        </>}
        {tab === 1 && <>
          <label className="ck"><input type="checkbox" checked={v.online} onChange={(e) => up({ online: e.target.checked })} />Sold online</label>
          {v.online && <div className="row"><F label="Price in US dollars" error={err.price_cents}><T inputMode="decimal" v={v.price} on={(price) => up({ price })} /></F><F label="Sale price (optional)" hint="Lower than the price." error={err.sale_price_cents}><T inputMode="decimal" v={v.sale} on={(sale) => up({ sale })} /></F></div>}
          <p className="mono">On the website it reads:</p><p className="big" style={{ fontSize: '1.5rem' }}>{!v.online ? 'Request a Quote' : Number.isNaN(cents(v.price)) ? 'Write a price' : v.sale.trim() && !Number.isNaN(cents(v.sale)) ? <><del>{money(cents(v.price))}</del> {money(cents(v.sale))}</> : money(cents(v.price))}</p>
        </>}
        {tab === 2 && <Specs v={v} up={up} kind={line?.schematic ?? 'none'} />}
        {tab === 3 && (pid ? <Media pid={pid} v={v} done={media} /> : <p>Save the product as a draft first, then add pictures.</p>)}
        {tab === 4 && (pid ? <Docs query={`product_id=${pid}`} fields={{ product_id: pid }} /> : <p>Save the product as a draft first, then add documents.</p>)}
      </div>
      {pid > 0 && <p style={{ marginTop: '1rem' }}><button type="button" className="b b--bad" onClick={async () => { if (await ask(`Move ${was.name} to the Trash?`, 'It disappears from the website immediately. You can restore it from the Trash.', 'Move to Trash', true)) { const r = await post('products.php', { action: 'trash', id: pid }); if (r.ok) { published(r, `${was.name} is in the Trash.`); go('/products'); } else tell(say(r), true); } }}>Move to Trash</button></p>}
    </>
  );
}

function Specs({ v, up, kind }: { v: V; up: (o: Partial<V>) => void; kind: string }) {
  const g = (i: number, o: object) => up({ specs: v.specs.map((x, j) => (j === i ? { ...x, ...o } : x)) });
  const t = (i: number, o: object) => up({ spec_tables: v.spec_tables.map((x, j) => (j === i ? { ...x, ...o } : x)) });
  return (
    <div>
      <div>
        {v.specs.map((s, i) => (
          <section key={i} className="spec" aria-label={`Group ${s.title || i + 1}`}><div className="spec__h"><T aria-label="Group title" placeholder="Group title" v={s.title} on={(title) => g(i, { title })} /><UpDown i={i} n={v.specs.length} name={`group ${i + 1}`} on={(d) => up({ specs: move(v.specs, i, d) })} /><button type="button" className="b b--s" onClick={() => up({ specs: v.specs.filter((_, j) => j !== i) })}>Remove group</button></div>
            {s.rows.map((r: any, k: number) => { const row = (o: object) => g(i, { rows: s.rows.map((x: any, j: number) => (j === k ? { ...x, ...o } : x)) }); return <div key={k} className="spec__r"><T aria-label="Label" placeholder="Label" v={r.label} on={(label) => row({ label })} /><T aria-label={`Value of ${r.label || 'this row'}`} placeholder="Value" v={r.value} on={(value) => row({ value })} /><Pick aria-label={`Shown in the schematic as (${r.label || 'this row'})`} v={r.key ?? ''} of={KEYS} on={(key) => row({ key })} /><span className="spec__a"><UpDown i={k} n={s.rows.length} name={r.label || 'row'} on={(d) => g(i, { rows: move(s.rows, k, d) })} /><button type="button" className="b b--s b--i" aria-label={`Remove ${r.label || 'row'}`} onClick={() => g(i, { rows: s.rows.filter((_: any, j: number) => j !== k) })}>×</button></span></div>; })}
            <button type="button" className="b b--s" onClick={() => g(i, { rows: [...s.rows, { label: '', value: '' }] })}>Add row</button></section>
        ))}
        <button type="button" className="b" onClick={() => up({ specs: [...v.specs, { title: '', rows: [{ label: '', value: '' }] }] })}>Add group</button>
        <h2 style={{ marginBlock: '1.5rem 0.5rem' }}>Tables</h2><p className="mono" style={{ marginBottom: '0.75rem' }}>Copy cells in a spreadsheet and paste them into any cell to fill the table.</p>
        {v.spec_tables.map((b, i) => {
          const all: string[][] = [b.head, ...b.rows];
          const put = (a: string[][]) => t(i, { head: a[0], rows: a.slice(1) });
          const paste = (text: string, y: number, x: number) => { const cells = text.replace(/\r/g, '').replace(/\n$/, '').split('\n').map((l) => l.split('\t')), w = Math.min(12, Math.max(all[0].length, x + Math.max(...cells.map((c) => c.length)))), a = Array.from({ length: Math.min(101, Math.max(all.length, y + cells.length)) }, (_, r) => Array.from({ length: w }, (_, c) => all[r]?.[c] ?? '')); cells.forEach((l, r) => l.forEach((c, k) => { if (a[y + r] && x + k < w) a[y + r][x + k] = c.trim(); })); put(a); };
          return <section key={i} className="spec" aria-label={`Table ${b.title || i + 1}`}><div className="spec__h"><T aria-label="Table title" placeholder="Table title" v={b.title} on={(title) => t(i, { title })} /><button type="button" className="b b--s" onClick={() => up({ spec_tables: v.spec_tables.filter((_, j) => j !== i) })}>Remove table</button></div><div className="tbl"><table className="grid-t"><tbody>{all.map((r, y) => <tr key={y}>{r.map((c, x) => <td key={x}><input aria-label={y ? `Row ${y}, column ${x + 1}` : `Heading ${x + 1}`} style={y ? undefined : { fontWeight: 600 }} value={c} onChange={(e) => put(all.map((q, n) => (n === y ? q.map((z, m) => (m === x ? e.target.value : z)) : q)))} onPaste={(e) => { const s = e.clipboardData.getData('text'); if (/[\t\n]/.test(s.trim())) { e.preventDefault(); paste(s, y, x); } }} /></td>)}</tr>)}</tbody></table></div><div className="filters" style={{ marginTop: '0.5rem' }}><button type="button" className="b b--s" onClick={() => put([...all, all[0].map(() => '')])}>Add row</button><button type="button" className="b b--s" onClick={() => put(all.map((r) => [...r, '']))}>Add column</button>{all[0].length > 1 && <button type="button" className="b b--s" onClick={() => put(all.map((r) => r.slice(0, -1)))}>Remove last column</button>}{all.length > 2 && <button type="button" className="b b--s" onClick={() => put(all.slice(0, -1))}>Remove last row</button>}</div></section>;
        })}
        <button type="button" className="b" onClick={() => up({ spec_tables: [...v.spec_tables, { title: '', head: ['', ''], rows: [['', '']] }] })}>Add table</button>
      </div>
      {kind !== 'none' && <aside aria-label="Schematic preview" style={{ marginTop: '1.5rem' }}><h2>In the schematic</h2><Suspense fallback={null}><Schematic kind={kind as any} rows={rowsOf(v.specs)} /></Suspense></aside>}
    </div>
  );
}

const MB = 1048576;
function Media({ pid, v, done }: { pid: number; v: V; done: (r: Res) => void }) {
  const [over, setOver] = useState(false), [note, setNote] = useState('');
  const send = async (files: FileList | null) => {
    const a = [...(files ?? [])];
    for (const [i, f] of a.entries()) {
      if (f.size > 8 * MB) { tell(`${f.name} is over 8 MB.`, true); continue; }
      setNote(`Uploading ${i + 1} of ${a.length}: ${f.name}`);
      const r = await upload('product-images.php', { action: 'upload', product_id: pid, alt: v.name }, f);
      done(r);
      if (r.ok) published(r, `${f.name} added.`);
    }
    setNote('');
  };
  const act = async (o: object, text: string) => { const r = await post('product-images.php', o); done(r); if (r.ok) published(r, text); };
  return (
    <>
      <div className={`drop${over ? ' is-over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }}><label className="f-l" htmlFor="pics">Drop pictures here, or choose them</label><input id="pics" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => { send(e.target.files); e.target.value = ''; }} /><span className="mono" role="status">{note || 'JPEG, PNG or WebP, up to 8 MB each.'}</span></div>
      <ul className="pics">{v.images.map((m, i) => <li key={m.id} className={+m.is_primary ? 'is-1' : undefined}><img src={m.thumb} alt={m.alt} /><F label="Description of the picture"><input type="text" defaultValue={m.alt} onBlur={(e) => { if (e.target.value !== m.alt) act({ action: 'alt', id: m.id, alt: e.target.value }, 'Description saved.'); }} /></F><div className="spec__a" style={{ flexWrap: 'wrap' }}><UpDown i={i} n={v.images.length} name={`picture ${i + 1}`} on={(d) => act({ action: 'reorder', product_id: pid, ids: move(v.images, i, d).map((x) => x.id) }, 'Order saved.')} />{+m.is_primary ? <span className="st">Main picture</span> : <button type="button" className="b b--s" onClick={() => act({ action: 'primary', id: m.id }, 'Main picture changed.')}>Make main</button>}<button type="button" className="b b--s b--bad" onClick={async () => { if (await ask('Delete this picture?', 'It cannot be brought back.', 'Delete', true)) act({ action: 'delete', id: m.id }, 'Picture deleted.'); }}>Delete</button></div></li>)}</ul>
    </>
  );
}

const DOC: [string, string][] = [['datasheet', 'Datasheet'], ['manual', 'Manual'], ['catalog', 'Catalog'], ['other', 'Other']];
export function Docs({ query, fields }: { query: string; fields: Record<string, number> }) {
  const [r, , put] = useGet(`documents.php?${query}`);
  const [title, setTitle] = useState(''), [kind, setKind] = useState('datasheet'), [file, setFile] = useState<File | null>(null), [err, setErr] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false);
  const add = async () => { if (!file) { tell('Choose a PDF first.', true); return; } if (file.size > 25 * MB) { tell('The PDF is over 25 MB.', true); return; } setBusy(true); const x = await upload('documents.php', { action: 'upload', title, kind, ...fields }, file); setBusy(false); setErr(x.errors ?? {}); if (x.ok) { put(x); setTitle(''); setFile(null); published(x, 'Document added.'); } else tell(say(x), true); };
  return (
    <>
      {r?.ok && <Table head={['Title', 'Kind', 'Size', '']} empty="No documents yet.">{r.rows.map((d: any) => <tr key={d.id}><th scope="row"><a className="link" href={d.file_path} target="_blank" rel="noopener">{d.title}</a></th><td>{d.kind}</td><td className="n">{(d.file_bytes / MB).toFixed(1)} MB</td><td><div className="acts"><button type="button" className="b b--s b--bad" aria-label={`Delete ${d.title}`} onClick={async () => { if (await ask(`Delete ${d.title}?`, 'It disappears from the website immediately.', 'Delete', true)) { const x = await post('documents.php', { action: 'delete', id: d.id }); if (x.ok) { put(x); published(x, 'Document deleted.'); } else tell(say(x), true); } }}>Delete</button></div></td></tr>)}</Table>}
      <section className="spec" style={{ marginTop: '1rem' }} aria-label="Add a document"><div className="row"><F label="Title" error={err.title}><T v={title} on={setTitle} /></F><F label="Kind"><Pick v={kind} on={setKind} of={DOC} /></F></div><F label="PDF file" hint="Up to 25 MB."><input key={file ? 1 : 0} type="file" accept="application/pdf" onChange={(e) => { if (e.target.files?.[0]) setFile(e.target.files[0]); }} /></F>{file && <p className="mono" style={{ marginBottom: '0.75rem' }}>{file.name}</p>}<button type="button" className="b" disabled={busy} onClick={add}>Add document</button></section>
    </>
  );
}
