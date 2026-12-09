import { useEffect, useState } from 'react';
import { money } from '../lib/money';
import { post, say, type User } from './api';
import { Docs } from './Editor';
import { ask, F, go, move, Pager, Pick, published, qs, St, T, Table, tell, Top, UpDown, useGet } from './ui';

export function Products({ me, trash }: { me: User; trash: boolean }) {
  const [f, set] = useState({ q: '', category: '', status: '', priced: '', page: 1 });
  const on = (k: string) => (v: string | number) => set((o) => ({ ...o, page: 1, [k]: v }));
  const [cats] = useGet('categories.php');
  const [r, load, put] = useGet(`products.php?${qs({ ...f, trash: trash ? 1 : '' })}`);
  const [drag, setDrag] = useState<number | null>(null);
  const sortable = !trash && !!f.category && !f.q && !f.status && !f.priced;
  const run = async (action: string, p: any, text: string) => { const x = await post('products.php', { action, id: p.id }); if (x.ok) { published(x, text); load(); } else tell(say(x), true); return x; };
  const order = async (rows: any[]) => { put({ ...r!, rows }); const x = await post('products.php', { action: 'reorder', category_id: f.category, ids: rows.map((p) => p.id) }); if (x.ok) published(x, 'Order saved.'); else tell(say(x), true); };
  return (
    <>
      <Top title={trash ? 'Trash: products' : 'Products'}><a className="b" href={trash ? '#/products' : '#/products/trash'}>{trash ? 'Back to products' : 'Trash'}</a>{!trash && <a className="b b--go" href="#/products/new">Add product</a>}</Top>
      <div className="filters"><F label="Search"><T type="search" v={f.q} on={on('q')} /></F><F label="Line"><Pick v={f.category} on={on('category')} of={[['', 'All lines'], ...(cats?.rows ?? []).map((c: any) => [c.id, c.name])] as [string, string][]} /></F>{!trash && <><F label="Status"><Pick v={f.status} on={on('status')} of={[['', 'All'], ['published', 'Published'], ['draft', 'Draft']]} /></F><F label="Price"><Pick v={f.priced} on={on('priced')} of={[['', 'All'], ['1', 'Priced']]} /></F></>}</div>
      {!trash && <p className="mono" style={{ marginBottom: '0.75rem' }}>{sortable ? 'Drag rows, or use the arrows, to change the order on the website.' : 'Choose a line to change its order.'}</p>}
      {r?.ok && <><Table head={['', 'Product', 'Line', 'Price', 'Status', '']} empty={trash ? 'The Trash is empty.' : 'No products match.'}>{r.rows.map((p: any, i: number) => (
        <tr key={p.id} draggable={sortable} onDragStart={() => setDrag(i)} onDragOver={(e) => { if (drag !== null) e.preventDefault(); }} onDrop={() => { if (drag === null || drag === i) return; const a = [...r.rows]; a.splice(i, 0, a.splice(drag, 1)[0]); setDrag(null); order(a); }} onDragEnd={() => setDrag(null)}>
          <td>{p.thumb ? <img className="thumb" src={p.thumb} alt="" /> : <span className="thumb" />}</td>
          <th scope="row">{trash ? p.name : <a className="link" href={`#/products/${p.id}`}>{p.name}</a>}{p.sku && <><br /><span className="mono">{p.sku}</span></>}</th><td>{p.category}</td><td className="n">{p.price_cents ? money(p.sale_price_cents ?? p.price_cents) : 'Quote'}</td><td><St s={p.status} /></td>
          <td><div className="acts">{trash ? <><button type="button" className="b b--s" onClick={() => run('restore', p, `${p.name} is back.`)}>Restore</button>{me.role === 'owner' && <button type="button" className="b b--s b--bad" onClick={async () => { if (await ask(`Delete ${p.name} permanently?`, 'Its text, pictures and documents are removed for good. Past orders keep their copy of its name and price.', 'Delete permanently', true)) run('delete', p, `${p.name} was deleted.`); }}>Delete permanently</button>}</> : <>
            {sortable && <UpDown i={i} n={r.rows.length} name={p.name} on={(d) => order(move(r.rows, i, d))} />}
            <a className="b b--s" href={`#/products/${p.id}`} aria-label={`Edit ${p.name}`}>Edit</a>
            <button type="button" className="b b--s" aria-label={`Duplicate ${p.name}`} onClick={async () => { const x = await run('duplicate', p, 'Copied as a draft.'); if (x.ok) go(`/products/${x.id}`); }}>Duplicate</button>
            <button type="button" className="b b--s" aria-label={`${p.status === 'draft' ? 'Publish' : 'Unpublish'} ${p.name}`} onClick={() => run(p.status === 'draft' ? 'publish' : 'unpublish', p, p.status === 'draft' ? `${p.name} is on the website.` : `${p.name} is off the website.`)}>{p.status === 'draft' ? 'Publish' : 'Unpublish'}</button>
            <button type="button" className="b b--s" aria-label={`Move ${p.name} to Trash`} onClick={async () => { if (await ask(`Move ${p.name} to the Trash?`, 'It disappears from the website immediately. You can restore it from the Trash.', 'Move to Trash', true)) run('trash', p, `${p.name} is in the Trash.`); }}>Trash</button></>}</div></td>
        </tr>))}</Table><Pager r={r} on={on('page')} /></>}
    </>
  );
}

const KINDS: [string, string][] = [['none', 'None'], ['thermal-core', 'Thermal core'], ['monocular', 'Thermal scope'], ['oled', 'oLED display'], ['flcos', 'FLCOS display'], ['soc', 'ERG1045 processor']];
export function Categories() {
  const [r, load, put] = useGet('categories.php');
  const [v, set] = useState<any>(null), [err, setErr] = useState<Record<string, string>>({});
  const save = async () => { const x = await post('categories.php', { action: 'save', ...v, is_visible: v.is_visible ? 1 : 0 }); if (x.ok) { published(x, 'Line saved.'); set(null); setErr({}); load(); } else { setErr(x.errors ?? {}); tell(say(x), true); } };
  const order = async (rows: any[]) => { put({ ...r!, rows }); const x = await post('categories.php', { action: 'reorder', ids: rows.map((c) => c.id) }); if (x.ok) published(x, 'Order saved.'); else tell(say(x), true); };
  useEffect(() => { if (v) document.getElementById('line-form')?.scrollIntoView({ block: 'start' }); }, [v?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const up = (k: string) => (x: any) => set({ ...v, [k]: x });
  return (
    <>
      <Top title="Product lines"><button type="button" className="b b--go" onClick={() => set({ name: '', slug: '', intro_md: '', more_md: '', note_path: '', schematic: 'none', is_visible: 1 })}>Add line</button></Top>
      {r?.ok && <Table head={['Line', 'Products', 'On the website', '']}>{r.rows.map((c: any, i: number) => <tr key={c.id}><th scope="row">{c.name}</th><td className="n">{c.products}</td><td>{+c.is_visible ? 'Shown' : 'Hidden'}</td><td><div className="acts"><UpDown i={i} n={r.rows.length} name={c.name} on={(d) => order(move(r.rows, i, d))} /><button type="button" className="b b--s" aria-label={`Edit ${c.name}`} onClick={() => set({ ...c, note_path: c.note_path ?? '', is_visible: +c.is_visible })}>Edit</button><button type="button" className="b b--s" aria-label={`Delete ${c.name}`} onClick={async () => { if (await ask(`Delete ${c.name}?`, 'Only an empty line can be deleted.', 'Delete', true)) { const x = await post('categories.php', { action: 'delete', id: c.id }); tell(x.ok ? 'Line deleted.' : say(x), !x.ok); load(); } }}>Delete</button></div></td></tr>)}</Table>}
      {v && <form id="line-form" className="card" style={{ marginTop: '1rem' }} onSubmit={(e) => { e.preventDefault(); save(); }}><h2>{v.id ? `Edit ${v.name}` : 'New line'}</h2><div className="row"><F label="Name" error={err.name}><T v={v.name} on={up('name')} /></F>{v.id ? <F label="Address" hint="Fixed once made."><T v={`/products/#${v.slug}`} on={() => {}} readOnly /></F> : <F label="Short name for the address" hint="Small letters, numbers and hyphens. It cannot change later." error={err.slug}><T v={v.slug} on={up('slug')} /></F>}<F label="Drawing" hint="The schematic its product pages show."><Pick v={v.schematic} on={up('schematic')} of={KINDS} /></F><F label="Link to a technology note" hint="For example /oled-displays/" error={err.note_path}><T v={v.note_path} on={up('note_path')} /></F></div><F label="Introduction" error={err.intro_md}><textarea value={v.intro_md} onChange={(e) => up('intro_md')(e.target.value)} /></F><F label="More text" hint="Shown under the introduction, folded away." error={err.more_md}><textarea value={v.more_md} onChange={(e) => up('more_md')(e.target.value)} /></F><label className="ck"><input type="checkbox" checked={!!v.is_visible} onChange={(e) => up('is_visible')(e.target.checked ? 1 : 0)} />Show this line on the website</label><div className="filters" style={{ marginTop: '1rem' }}><button className="b b--go">Save line</button><button type="button" className="b" onClick={() => set(null)}>Cancel</button></div></form>}
      {v?.id && <section className="card"><h2>Documents of {v.name}</h2><Docs key={v.id} query={`category_id=${v.id}`} fields={{ category_id: +v.id }} /></section>}
    </>
  );
}
