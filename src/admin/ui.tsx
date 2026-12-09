import { useCallback, useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactElement, type ReactNode, cloneElement } from 'react';
import { fieldText, get, type Res } from './api';

// ---------------------------------------------------------------- hash routing, with a guard for unsaved work
export const guard = { dirty: false };
export const path = () => location.hash.replace(/^#/, '') || '/';
export function usePath() {
  const [p, set] = useState(path);
  useEffect(() => {
    let last = location.hash, back = false;
    const f = async () => {
      if (back) { back = false; return; }
      const to = location.hash;
      if (guard.dirty && to !== last) {
        back = true; location.hash = last || '#/';
        if (!(await ask('Leave without saving?', 'Your changes on this page will be lost.', 'Leave'))) return;
        guard.dirty = false; location.hash = to; return;
      }
      last = to; set(path());
    };
    const out = (e: BeforeUnloadEvent) => { if (guard.dirty) e.preventDefault(); };
    addEventListener('hashchange', f); addEventListener('beforeunload', out);
    return () => { removeEventListener('hashchange', f); removeEventListener('beforeunload', out); };
  }, []);
  return p;
}
export const go = (to: string) => { guard.dirty = false; location.hash = to; };

// ---------------------------------------------------------------- one question, one message
type Ask = { title: string; text: string; yes: string; bad: boolean; done: (v: boolean) => void };
let openAsk: (a: Ask) => void = () => {};
let openSay: (m: ReactNode, bad: boolean) => void = () => {};
export const ask = (title: string, text: string, yes = 'OK', bad = false) => new Promise<boolean>((done) => openAsk({ title, text, yes, bad, done }));
export const tell = (m: ReactNode, bad = false) => openSay(m, bad);
export function Hosts() {
  const [q, setQ] = useState<Ask | null>(null);
  const [m, setM] = useState<{ t: ReactNode; bad: boolean } | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { let t = 0; openAsk = setQ; openSay = (x, bad) => { setM({ t: x, bad }); clearTimeout(t); t = window.setTimeout(() => setM(null), bad ? 9000 : 6000); }; }, []);
  useEffect(() => { if (q) ref.current?.showModal(); }, [q]);
  const end = (v: boolean) => { ref.current?.close(); q?.done(v); setQ(null); };
  return (
    <>
      {q && <dialog ref={ref} aria-labelledby="ask-t" onCancel={(e) => { e.preventDefault(); end(false); }}><h2 id="ask-t">{q.title}</h2><p>{q.text}</p><div><button type="button" className="b" onClick={() => end(false)}>Cancel</button><button type="button" className={`b ${q.bad ? 'b--bad' : 'b--go'}`} onClick={() => end(true)}>{q.yes}</button></div></dialog>}
      <div className={`say${m?.bad ? ' say--bad' : ''}`} role="status">{m?.t}</div>
    </>
  );
}

// ---------------------------------------------------------------- fields
export function F({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: ReactElement<any> }) {
  const id = useId();
  return <div className="f-in"><label className="f-l" htmlFor={id}>{label}</label>{cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? `${id}-h` : undefined })}<span id={`${id}-h`} style={{ fontWeight: 400 }}>{error ? <em>{fieldText(error)}</em> : hint ? <small>{hint}</small> : null}</span></div>;
}
export const T = ({ v, on, ...p }: { v: string; on: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => <input type="text" {...p} value={v} onChange={(e) => on(e.target.value)} />;
export const Pick = ({ v, on, of, ...p }: { v: string | number; on: (v: string) => void; of: [string | number, string][]; [k: string]: any }) => <select {...p} value={v} onChange={(e) => on(e.target.value)}>{of.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>;
export const Top = ({ title, children }: { title: string; children?: ReactNode }) => { useEffect(() => { document.title = `${title} | AEMC admin`; }, [title]); return <div className="top"><h1 tabIndex={-1}>{title}</h1><div>{children}</div></div>; };
export const St = ({ s }: { s: string }) => <span className={`st st--${s}`}>{s[0].toUpperCase() + s.slice(1)}</span>;
export const when = (utc: string | null) => (utc ? new Date(`${utc.replace(' ', 'T')}Z`).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never');

// ---------------------------------------------------------------- data
export function useGet(url: string | null): [Res | null, () => void, (r: Res) => void] {
  const [r, set] = useState<Res | null>(null);
  const load = useCallback(() => { if (url) get(url).then(set); }, [url]);
  useEffect(() => { let on = true; if (url) get(url).then((x) => { if (on) set(x); }); return () => { on = false; }; }, [url]);
  return [r, load, set];
}
export const qs = (o: Record<string, string | number>) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v !== 0).map(([k, v]) => [k, String(v)])).toString();
export const Pager = ({ r, on }: { r: Res; on: (p: number) => void }) => (r.pages > 1 ? <nav className="pager" aria-label="Pages"><button type="button" className="b b--s" disabled={r.page <= 1} onClick={() => on(r.page - 1)}>Previous</button><span className="mono">Page {r.page} of {r.pages}</span><button type="button" className="b b--s" disabled={r.page >= r.pages} onClick={() => on(r.page + 1)}>Next</button></nav> : null);
export const Table = ({ head, empty, children }: { head: string[]; empty?: string; children: ReactNode[] }) => (children.length ? <div className="tbl" tabIndex={0} role="region" aria-label="List"><table><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead><tbody>{children}</tbody></table></div> : <p className="card">{empty ?? 'Nothing here.'}</p>);
export const move = <X,>(a: X[], i: number, d: number) => { const b = [...a], j = i + d; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j], b[i]]; return b; };
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
/** Saving may work while static publishing does not: say so. */
export const published = (r: Res, text: ReactNode) => (r.publish && r.publish !== 'no_build' ? tell('Saved. The website folder could not be updated, so pages load from the database instead.', true) : tell(text));
export const UpDown = ({ i, n, on, name }: { i: number; n: number; on: (d: number) => void; name: string }) => <><button type="button" className="b b--s b--i" disabled={i === 0} aria-label={`Move ${name} up`} onClick={() => on(-1)}>↑</button><button type="button" className="b b--s b--i" disabled={i === n - 1} aria-label={`Move ${name} down`} onClick={() => on(1)}>↓</button></>;
