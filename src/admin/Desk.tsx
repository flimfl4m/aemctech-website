// Dashboard, orders, enquiries, and the owner's screens.
import { useEffect, useState } from 'react';
import { money } from '../lib/money';
import { post, say, type User } from './api';
import { ask, F, go, Pager, Pick, qs, St, T, Table, tell, Top, useGet, when } from './ui';

export function Dashboard() {
  const [d, load] = useGet('dashboard.php');
  if (!d?.ok) return <Top title="Dashboard" />;
  const p = d.publisher;
  const republish = async () => { const r = await post('publish.php', {}); tell(r.ok && !r.publish ? 'Every page has been published again.' : r.publish === 'not_writable' ? 'The website folder cannot be written to.' : 'Publishing did not finish. Try again.', !r.ok || !!r.publish); load(); };
  return (
    <>
      <Top title="Dashboard"><a className="b b--go" href="#/products/new">Add product</a></Top>
      <div className="cols">
        <section className="card"><h2>New orders</h2><p className="big">{d.orders.new}</p><ul>{d.orders.latest.map((o: any) => <li key={o.id}><a className="link" href={`#/orders/${o.id}`}>{o.number}</a> {o.name}, {money(o.subtotal_cents)} <St s={o.status} /></li>)}</ul></section>
        <section className="card"><h2>New enquiries</h2><p className="big">{d.enquiries.new}</p><ul>{d.enquiries.latest.map((o: any) => <li key={o.id}><a className="link" href={`#/enquiries/${o.id}`}>{o.name}</a> {o.product_name || 'Contact form'} <St s={o.status} /></li>)}</ul></section>
        <section className="card"><h2>Content</h2><dl className="kv"><dt>Products</dt><dd>{d.products.published} published, {d.products.draft} draft, {d.products.trash} in the Trash</dd><dt>News</dt><dd>{d.posts.published} published, {d.posts.draft} draft, {d.posts.trash} in the Trash</dd></dl></section>
        <section className="card"><h2>Publishing</h2>{!p.available && <p className="warn">Static publishing: not available. The website still works, but search engines see less of it. Ask your host to make the website folder writable.</p>}{!d.gd && <p className="warn">Picture uploads are off: this server has no GD.</p>}<dl className="kv"><dt>Pages written</dt><dd>{p.files}</dd><dt>Last time</dt><dd>{p.at ? new Date(p.at).toLocaleString('en-US') : 'Never'}</dd><dt>Build</dt><dd className="mono">{(p.build ?? 'none').slice(0, 10)}{p.published !== p.build ? ' (not yet published)' : ''}</dd><dt>Upload limit</dt><dd>{Math.floor(d.uploadLimit / 1048576)} MB</dd></dl><button type="button" className="b" style={{ marginTop: '1rem' }} onClick={republish}>Republish all pages</button></section>
      </div>
    </>
  );
}

const STATUSES = ['new', 'confirmed', 'invoiced', 'paid', 'shipped', 'completed', 'cancelled'];
const opt = (a: string[], all: string): [string, string][] => [['', all], ...a.map((s): [string, string] => [s, s[0].toUpperCase() + s.slice(1)])];
export function Orders() {
  const [f, set] = useState({ q: '', status: '', from: '', to: '', page: 1 });
  const on = (k: string) => (v: string | number) => set((o) => ({ ...o, page: 1, [k]: v }));
  const [r] = useGet(`orders.php?${qs(f)}`);
  return (
    <>
      <Top title="Orders"><a className="b" href={`/api/admin/orders.php?${qs({ ...f, page: 0 })}&csv=1`} download>Export CSV</a></Top>
      <div className="filters"><F label="Search"><T type="search" v={f.q} on={on('q')} /></F><F label="Status"><Pick v={f.status} on={on('status')} of={opt(STATUSES, 'All')} /></F><F label="From"><T type="date" v={f.from} on={on('from')} /></F><F label="To"><T type="date" v={f.to} on={on('to')} /></F></div>
      {r?.ok && <><Table head={['Order', 'Customer', 'Subtotal', 'Status', 'Received']} empty="No orders match.">{r.rows.map((o: any) => <tr key={o.id}><th scope="row"><a className="link" href={`#/orders/${o.id}`}>{o.number}</a></th><td>{o.name}{o.company && <><br /><span className="mono">{o.company}</span></>}</td><td className="n">{money(o.subtotal_cents)}</td><td><St s={o.status} /></td><td>{when(o.created_at)}</td></tr>)}</Table><Pager r={r} on={on('page')} /></>}
    </>
  );
}
export function Order({ id }: { id: string }) {
  const [r, , put] = useGet(`orders.php?id=${id}`);
  const [status, setStatus] = useState('new'), [note, setNote] = useState('');
  useEffect(() => { if (r?.ok) { setStatus(r.order.status); setNote(r.order.admin_note ?? ''); } }, [r]);
  if (!r) return null;
  if (!r.ok) return <><Top title="Not found" /><p className="card">{say(r)}</p></>;
  const o = r.order;
  const save = async () => { const x = await post('orders.php', { action: 'update', id: o.id, status, admin_note: note }); if (x.ok) { put(x); tell('Order saved.'); } else tell(say(x), true); };
  return (
    <>
      <Top title={`Order ${o.number}`}><a className="b" href={`mailto:${encodeURIComponent(o.email)}?subject=${encodeURIComponent(`Your AEMC Technologies order request ${o.number}`)}`}>Reply by email</a><button type="button" className="b" onClick={() => print()}>Print</button></Top>
      {!o.mail_sent && <p className="warn">The email about this order could not be sent. The order itself is safe here.</p>}
      <div className="cols">
        <section className="card"><h2>Customer</h2><dl className="kv"><dt>Name</dt><dd>{o.name}</dd><dt>Company</dt><dd>{o.company || 'Not given'}</dd><dt>Email</dt><dd>{o.email}</dd><dt>Phone</dt><dd>{o.phone}</dd><dt>Address</dt><dd>{[o.address1, o.address2, `${o.city}, ${o.region} ${o.postal_code}`, o.country_name].filter(Boolean).join('\n')}</dd><dt>Notes</dt><dd>{o.notes || 'None'}</dd><dt>Received</dt><dd>{when(o.created_at)}</dd></dl></section>
        <section className="card no-print"><h2>Progress</h2><F label="Status"><Pick v={status} on={setStatus} of={opt(STATUSES, '').slice(1)} /></F><F label="Internal note" hint="The customer never sees this."><textarea value={note} onChange={(e) => setNote(e.target.value)} /></F><button type="button" className="b b--go" onClick={save}>Save</button></section>
      </div>
      <section className="card" style={{ marginTop: '1rem' }}><h2>Items</h2><Table head={['Product', 'SKU', 'Each', 'Quantity', 'Total']}>{[...o.items.map((i: any) => <tr key={i.id}><th scope="row">{i.name}</th><td>{i.sku}</td><td className="n">{money(i.unit_price_cents)}</td><td className="n">{i.quantity}</td><td className="n">{money(i.line_total_cents)}</td></tr>), <tr key="s"><th scope="row" colSpan={4}>Subtotal (shipping, taxes and payment to be confirmed)</th><td className="n"><b>{money(o.subtotal_cents)}</b></td></tr>]}</Table></section>
      {o.log.length > 0 && <section className="card no-print"><h2>History</h2><ul>{o.log.map((l: any, i: number) => { const d = JSON.parse(l.detail ?? '{}'); return <li key={i}><span className="mono">{when(l.created_at)}</span> {l.name ?? 'System'}: {l.action === 'status' ? `${d.from} to ${d.to}` : 'changed the note'}</li>; })}</ul></section>}
    </>
  );
}

export function Enquiries() {
  const [f, set] = useState({ q: '', status: '', form: '', page: 1 });
  const on = (k: string) => (v: string | number) => set((o) => ({ ...o, page: 1, [k]: v }));
  const [r] = useGet(`enquiries.php?${qs(f)}`);
  return (
    <>
      <Top title="Enquiries"><a className="b" href={`/api/admin/enquiries.php?${qs({ ...f, page: 0 })}&csv=1`} download>Export CSV</a></Top>
      <div className="filters"><F label="Search"><T type="search" v={f.q} on={on('q')} /></F><F label="Status"><Pick v={f.status} on={on('status')} of={opt(['new', 'handled', 'spam'], 'All but spam')} /></F><F label="Form"><Pick v={f.form} on={on('form')} of={[['', 'Both'], ['contact', 'Contact'], ['quote', 'Quote']]} /></F></div>
      {r?.ok && <><Table head={['From', 'About', 'Message', 'Status', 'Received']} empty="No enquiries match.">{r.rows.map((e: any) => <tr key={e.id}><th scope="row"><a className="link" href={`#/enquiries/${e.id}`}>{e.name}</a></th><td>{e.product_name || 'Contact form'}</td><td>{e.start}</td><td><St s={e.status} /></td><td>{when(e.created_at)}</td></tr>)}</Table><Pager r={r} on={on('page')} /></>}
    </>
  );
}
export function Enquiry({ id }: { id: string }) {
  const [r, , put] = useGet(`enquiries.php?id=${id}`);
  const [note, setNote] = useState('');
  useEffect(() => { if (r?.ok) setNote(r.enquiry.admin_note ?? ''); }, [r]);
  if (!r) return null;
  if (!r.ok) return <><Top title="Not found" /><p className="card">{say(r)}</p></>;
  const e = r.enquiry;
  const save = async (status: string) => { const x = await post('enquiries.php', { action: 'update', id: e.id, status, admin_note: note }); if (x.ok) { put(x); tell('Enquiry saved.'); } else tell(say(x), true); };
  const del = async () => { if (await ask('Delete this enquiry?', 'It cannot be brought back.', 'Delete', true)) { const x = await post('enquiries.php', { action: 'delete', id: e.id }); if (x.ok) { tell('Enquiry deleted.'); go('/enquiries'); } else tell(say(x), true); } };
  return (
    <>
      <Top title={`Enquiry from ${e.name}`}><a className="b" href={`mailto:${encodeURIComponent(e.email)}?subject=${encodeURIComponent('Your enquiry to AEMC Technologies')}`}>Reply by email</a></Top>
      <div className="cols">
        <section className="card"><h2>Message</h2><dl className="kv"><dt>About</dt><dd>{e.product_name || e.topic_label}</dd><dt>Email</dt><dd>{e.email}</dd><dt>Phone</dt><dd>{e.phone || 'Not given'}</dd><dt>Page</dt><dd>{e.page_path}</dd><dt>Received</dt><dd>{when(e.created_at)}</dd><dt>Message</dt><dd>{e.message}</dd></dl></section>
        <section className="card"><h2>Progress <St s={e.status} /></h2><F label="Internal note"><textarea value={note} onChange={(x) => setNote(x.target.value)} /></F><div className="filters"><button type="button" className="b b--go" onClick={() => save('handled')}>Mark handled</button><button type="button" className="b" onClick={() => save(e.status)}>Save note</button>{e.status !== 'new' && <button type="button" className="b" onClick={() => save('new')}>Mark new</button>}<button type="button" className="b" onClick={() => save('spam')}>Mark spam</button><button type="button" className="b b--bad" onClick={del}>Delete</button></div></section>
      </div>
    </>
  );
}

export function Subscribers() {
  const [f, set] = useState({ q: '', page: 1 });
  const [r, load] = useGet(`subscribers.php?${qs(f)}`);
  const del = async (s: any) => { if (await ask('Remove this subscriber?', s.email, 'Remove', true)) { const x = await post('subscribers.php', { action: 'remove', id: s.id }); tell(x.ok ? 'Removed.' : say(x), !x.ok); load(); } };
  return <><Top title="Subscribers"><a className="b" href="/api/admin/subscribers.php?csv=1" download>Export CSV</a></Top><div className="filters"><F label="Search"><T type="search" v={f.q} on={(q) => set({ q, page: 1 })} /></F></div>{r?.ok && <><Table head={['Email', 'Subscribed', '']} empty="No subscribers yet.">{r.rows.map((s: any) => <tr key={s.id}><th scope="row">{s.email}</th><td>{when(s.consent_at)}</td><td><div className="acts"><button type="button" className="b b--s" onClick={() => del(s)}>Remove</button></div></td></tr>)}</Table><Pager r={r} on={(page) => set({ ...f, page })} /></>}</>;
}

export function Users({ me }: { me: User }) {
  const [r, , put] = useGet('users.php');
  const blank = { name: '', email: '', password: '', role: 'editor' };
  const [v, set] = useState(blank), [err, setErr] = useState<Record<string, string>>({}), [pw, setPw] = useState<{ id: number; name: string; v: string } | null>(null);
  const run = async (body: object, text: string) => { const x = await post('users.php', body); if (x.ok) { put(x); tell(text); setErr({}); } else { setErr(x.errors ?? {}); tell(say(x), true); } return x.ok; };
  return (
    <>
      <Top title="Users" />
      {r?.ok && <Table head={['Name', 'Email', 'Role', 'Last sign-in', '']}>{r.rows.map((u: any) => <tr key={u.id}><th scope="row">{u.name}{u.id === me.id ? ' (you)' : ''}</th><td>{u.email}</td><td><Pick aria-label={`Role of ${u.name}`} v={u.role} of={[['editor', 'Editor'], ['owner', 'Owner']]} on={(role) => run({ action: 'update', id: u.id, role, disabled: u.disabled_at ? 1 : 0 }, 'Role changed.')} /></td><td>{u.disabled_at ? <St s="disabled" /> : when(u.last_login_at)}</td><td>{u.id !== me.id && <div className="acts"><button type="button" className="b b--s" onClick={() => setPw({ id: u.id, name: u.name, v: '' })}>Set a temporary password</button><button type="button" className="b b--s" onClick={() => run({ action: 'update', id: u.id, role: u.role, disabled: u.disabled_at ? 0 : 1 }, u.disabled_at ? 'Account switched on.' : 'Account switched off.')}>{u.disabled_at ? 'Switch on' : 'Switch off'}</button></div>}</td></tr>)}</Table>}
      {pw && <form className="card" style={{ marginTop: '1rem' }} onSubmit={async (e) => { e.preventDefault(); if (await run({ action: 'password', id: pw.id, password: pw.v }, 'Temporary password set. They must change it when they sign in.')) setPw(null); }}><h2>Temporary password for {pw.name}</h2><F label="Temporary password" hint="At least 12 characters." error={err.password}><T v={pw.v} on={(x) => setPw({ ...pw, v: x })} autoComplete="off" /></F><button className="b b--go">Save</button></form>}
      <form className="card" style={{ marginTop: '1rem' }} onSubmit={async (e) => { e.preventDefault(); if (await run({ action: 'add', ...v }, 'User added.')) set(blank); }}><h2>Add a user</h2><div className="row"><F label="Name" error={err.name}><T v={v.name} on={(name) => set({ ...v, name })} /></F><F label="Email" error={err.email}><T type="email" v={v.email} on={(email) => set({ ...v, email })} /></F><F label="First password" hint="At least 12 characters. They must change it when they sign in." error={err.password}><T v={v.password} on={(password) => set({ ...v, password })} autoComplete="off" /></F><F label="Role" hint="Editors manage content, orders and enquiries. Owners can do everything."><Pick v={v.role} on={(role) => set({ ...v, role })} of={[['editor', 'Editor'], ['owner', 'Owner']]} /></F></div><button className="b b--go">Add user</button></form>
    </>
  );
}
export function Settings() {
  const [r] = useGet('settings.php');
  const [m, setM] = useState('');
  useEffect(() => { if (r?.ok) setM(String(r.enquiry_retention_months)); }, [r]);
  return <><Top title="Settings" />{r?.ok && <form className="card" onSubmit={async (e) => { e.preventDefault(); const x = await post('settings.php', { enquiry_retention_months: m }); tell(x.ok ? 'Settings saved.' : say(x), !x.ok); }}><F label="Delete enquiries after (months)" hint="0 keeps them forever."><T type="number" min={0} max={120} v={m} on={setM} /></F><dl className="kv" style={{ marginBottom: '1rem' }}><dt>Emailed to</dt><dd>{r.mail_to} (orders and enquiries; set at deploy)</dd><dt>Sent from</dt><dd>{r.mail_from}</dd></dl><button className="b b--go">Save</button></form>}</>;
}
export function Activity() {
  const [page, set] = useState(1);
  const [r] = useGet(`audit.php?page=${page}`);
  return <><Top title="Activity" />{r?.ok && <><Table head={['When', 'Who', 'What', 'Details']}>{r.rows.map((a: any) => <tr key={a.id}><td>{when(a.created_at)}</td><td>{a.name ?? 'Nobody signed in'}</td><td>{a.action.replace(/_/g, ' ')} {a.entity}</td><td>{Object.entries(JSON.parse(a.detail ?? '{}')).filter(([, v]) => v !== null).map(([k, v]) => `${k}: ${v}`).join(', ')}</td></tr>)}</Table><Pager r={r} on={set} /></>}</>;
}
