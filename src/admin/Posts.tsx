import { useEffect, useRef, useState } from 'react';
import { markdown } from '../lib/markdown';
import { get, post, say, upload, type Res, type User } from './api';
import { ask, F, go, guard, Pager, published, qs, slugify, St, T, Table, tell, Top, useGet, when } from './ui';

export function Posts({ me, trash }: { me: User; trash: boolean }) {
  const [f, set] = useState({ q: '', page: 1 });
  const [r, load] = useGet(`posts.php?${qs({ ...f, trash: trash ? 1 : '' })}`);
  const run = async (action: string, p: any, text: string) => { const x = await post('posts.php', { action, id: p.id }); if (x.ok) { published(x, text); load(); } else tell(say(x), true); };
  return (
    <>
      <Top title={trash ? 'Trash: news' : 'News'}><a className="b" href={trash ? '#/news' : '#/news/trash'}>{trash ? 'Back to news' : 'Trash'}</a>{!trash && <a className="b b--go" href="#/news/new">Add post</a>}</Top>
      <div className="filters"><F label="Search"><T type="search" v={f.q} on={(q) => set({ q, page: 1 })} /></F></div>
      {r?.ok && <><Table head={['Post', 'Date', 'Status', '']} empty={trash ? 'The Trash is empty.' : 'No posts match.'}>{r.rows.map((p: any) => <tr key={p.id}><th scope="row">{trash ? p.title : <a className="link" href={`#/news/${p.id}`}>{p.title}</a>}</th><td>{p.published_at ? when(p.published_at).replace(/, \d+:.*/, '') : 'Not set'}</td><td><St s={p.status} /></td><td><div className="acts">{trash ? <><button type="button" className="b b--s" onClick={() => run('restore', p, 'The post is back.')}>Restore</button>{me.role === 'owner' && <button type="button" className="b b--s b--bad" onClick={async () => { if (await ask('Delete this post permanently?', p.title, 'Delete permanently', true)) run('delete', p, 'The post was deleted.'); }}>Delete permanently</button>}</> : <><button type="button" className="b b--s" onClick={() => run(p.status === 'draft' ? 'publish' : 'unpublish', p, p.status === 'draft' ? 'The post is on the website.' : 'The post is off the website.')}>{p.status === 'draft' ? 'Publish' : 'Unpublish'}</button><button type="button" className="b b--s" aria-label={`Move ${p.title} to Trash`} onClick={async () => { if (await ask('Move this post to the Trash?', 'It disappears from the website immediately. You can restore it from the Trash.', 'Move to Trash', true)) run('trash', p, 'The post is in the Trash.'); }}>Trash</button></>}</div></td></tr>)}</Table><Pager r={r} on={(page) => set({ ...f, page })} /></>}
    </>
  );
}

const BLANK = { title: '', slug: '', date: '', excerpt: '', description: '', body_md: '', cover_alt: '', video_url: '', status: 'draft', revision: 0, thumb: null as string | null };
export function PostEditor({ id }: { id: string }) {
  const isNew = id === 'new', auto = useRef(isNew);
  const [pid, setPid] = useState(isNew ? 0 : +id), [v, setV] = useState(BLANK), [was, setWas] = useState(BLANK), [err, setErr] = useState<Record<string, string>>({}), [gone, setGone] = useState<Res | null>(null), [clash, setClash] = useState(false), [busy, setBusy] = useState(false);
  const take = (p: any) => { const x = { ...BLANK, ...p }; setV(x); setWas(x); guard.dirty = false; setClash(false); };
  const load = (n: number) => get(`posts.php?id=${n}`).then((r) => (r.ok ? take(r.post) : setGone(r)));
  useEffect(() => { if (!isNew) load(+id); return () => { guard.dirty = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const up = (o: Partial<typeof BLANK>) => { guard.dirty = true; setV((x) => ({ ...x, ...o })); };
  if (gone) return <><Top title="Not found" /><p className="card">{say(gone)}</p></>;
  const save = async (publish: boolean) => {
    if (was.status === 'published' && v.slug !== was.slug && !(await ask('Change the web address?', `The page moves from /${was.slug}/ to /${v.slug}/. The old address will lead to the new one.`, 'Change it'))) return;
    setBusy(true);
    const r = await post('posts.php', { action: 'save', id: pid, revision: v.revision, title: v.title, slug: v.slug, date: v.date, excerpt: v.excerpt, description: v.description, body_md: v.body_md, cover_alt: v.cover_alt, video_url: v.video_url, publish: publish ? 1 : 0 });
    setBusy(false);
    if (r.ok) { take(r.post); setErr({}); published(r, r.post.status === 'published' ? <>Live at <a href={`/${r.post.slug}/`} target="_blank" rel="noopener">/{r.post.slug}/</a></> : 'Draft saved.'); if (!pid) { setPid(r.id); history.replaceState(null, '', `#/news/${r.id}`); } } else if (r.error === 'conflict') setClash(true); else { setErr(r.errors ?? {}); tell(say(r), true); }
  };
  const cover = (r: Res) => { if (r.ok) { setV((x) => ({ ...x, thumb: r.post.thumb, revision: r.post.revision })); published(r, 'Cover saved.'); } else tell(say(r), true); };
  return (
    <>
      <Top title={pid ? was.title || 'Post' : 'Add post'}><a className="b" href="#/news">All news</a>{was.status === 'published' && <a className="b" href={`/${was.slug}/`} target="_blank" rel="noopener">View</a>}<button type="button" className="b" disabled={busy} onClick={() => save(false)}>{v.status === 'published' ? 'Save changes' : 'Save draft'}</button>{v.status !== 'published' && <button type="button" className="b b--go" disabled={busy} onClick={() => save(true)}>Publish</button>}</Top>
      {clash && <div className="warn" role="alert"><p>Someone else changed this post while you were editing. Your changes are not saved.</p><button type="button" className="b" onClick={() => load(pid)}>Load their version</button></div>}
      <div className="card">
        <F label="Title" error={err.title}><T v={v.title} on={(title) => up({ title, ...(auto.current ? { slug: slugify(title) } : {}) })} /></F>
        <div className="row"><F label="Web address" hint={`aemctech.com/${v.slug}/`} error={err.slug}><T v={v.slug} on={(slug) => { auto.current = false; up({ slug }); }} /></F><F label="Date" hint="Empty: the day it is published." error={err.date}><T type="date" v={v.date} on={(date) => up({ date })} /></F></div>
        <F label="Excerpt" hint="A sentence or two for the news list." error={err.excerpt}><textarea style={{ minHeight: '4.5rem' }} maxLength={400} value={v.excerpt} onChange={(e) => up({ excerpt: e.target.value })} /></F>
        <F label="Description for search engines" error={err.description}><T maxLength={255} v={v.description} on={(description) => up({ description })} /></F>
        <div className="cols"><F label="Text" hint="Blank line: new paragraph. ## or ### Heading. - or 1. List. > Quote. **Bold**. [Link text](https://…). | Table | cells |" error={err.body_md}><textarea rows={20} value={v.body_md} onChange={(e) => up({ body_md: e.target.value })} /></F><div><h2 className="prev-t">Preview</h2><div className="prev" dangerouslySetInnerHTML={{ __html: markdown(v.body_md, 'news') }} /></div></div>
        <F label="Video" hint="A YouTube or Vimeo address." error={err.video_url}><T v={v.video_url} on={(video_url) => up({ video_url })} /></F>
      </div>
      <section className="card"><h2>Cover picture</h2>{pid ? <>{v.thumb && <img src={v.thumb} alt={v.cover_alt} style={{ maxWidth: '20rem', marginBottom: '0.75rem' }} />}<F label="Choose a picture" hint="JPEG, PNG or WebP, up to 8 MB."><input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (e) => { const f = e.target.files?.[0]; if (f) cover(await upload('posts.php', { action: 'cover', id: pid }, f)); }} /></F><F label="Description of the picture" hint="Saved with the post."><T v={v.cover_alt} on={(cover_alt) => up({ cover_alt })} /></F>{v.thumb && <button type="button" className="b b--bad" onClick={async () => { if (await ask('Remove the cover?', 'The post stays.', 'Remove', true)) cover(await post('posts.php', { action: 'cover_delete', id: pid })); }}>Remove the cover</button>}</> : <p>Save the post as a draft first, then add a cover.</p>}</section>
      {pid > 0 && <p style={{ marginTop: '1rem' }}><button type="button" className="b b--bad" onClick={async () => { if (await ask('Move this post to the Trash?', 'It disappears from the website immediately. You can restore it from the Trash.', 'Move to Trash', true)) { const r = await post('posts.php', { action: 'trash', id: pid }); if (r.ok) { published(r, 'The post is in the Trash.'); go('/news'); } else tell(say(r), true); } }}>Move to Trash</button></p>}
    </>
  );
}
