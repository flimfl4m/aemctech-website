import { useState, type FormEvent, type ReactNode } from 'react';
import { post, say, type Res, type User } from './api';
import { F, T } from './ui';

const Frame = ({ title, inside, children }: { title: string; inside?: boolean; children: ReactNode }) => { const Box = inside ? 'div' : 'main'; return <div className={`door${inside ? ' door--in' : ''}`}><Box><img src="/icons/mark.svg" alt="AEMC Technologies" /><h1 tabIndex={-1}>{title}</h1>{children}</Box></div>; };
function useForm(init: Record<string, string>, send: (v: Record<string, string>) => Promise<Res>, done: (r: Res) => void) {
  const [v, set] = useState(init), [r, setR] = useState<Res | null>(null), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => { e.preventDefault(); setBusy(true); const x = await send(v); setBusy(false); setR(x); if (x.ok) done(x); };
  return { v, on: (k: string) => (x: string) => set((o) => ({ ...o, [k]: x })), err: r?.errors ?? {}, note: r && !r.ok ? <p className="err" role="alert" style={{ marginBottom: '1rem' }}>{say(r)}</p> : null, busy, submit };
}
const HINT = 'At least 12 characters.';

export function Setup({ done }: { done: (u: User) => void }) {
  const f = useForm({ token: '', name: '', email: '', password: '' }, (v) => post('setup.php', v), (r) => done(r.user));
  return <Frame title="Set up the admin"><form onSubmit={f.submit} noValidate>{f.note}<F label="Setup token" hint="In the file private/state/setup-token.txt on the server."><T v={f.v.token} on={f.on('token')} autoComplete="off" /></F><F label="Your name" error={f.err.name}><T v={f.v.name} on={f.on('name')} autoComplete="name" /></F><F label="Email" error={f.err.email}><T type="email" v={f.v.email} on={f.on('email')} autoComplete="username" /></F><F label="Password" hint={HINT} error={f.err.password}><T type="password" v={f.v.password} on={f.on('password')} autoComplete="new-password" /></F><button className="b b--go" disabled={f.busy}>Create the owner account</button></form></Frame>;
}
export function SignIn({ done }: { done: (u: User) => void }) {
  const f = useForm({ email: '', password: '' }, (v) => post('session.php', { action: 'login', ...v }), (r) => done(r.user));
  return <Frame title="Sign in"><form onSubmit={f.submit} noValidate>{f.note}<F label="Email"><T type="email" v={f.v.email} on={f.on('email')} autoComplete="username" /></F><F label="Password"><T type="password" v={f.v.password} on={f.on('password')} autoComplete="current-password" /></F><button className="b b--go" disabled={f.busy}>Sign in</button></form><a className="link" href="#/forgot">Forgot your password?</a></Frame>;
}
export function Forgot() {
  const [sent, setSent] = useState(false);
  const f = useForm({ email: '' }, (v) => post('password.php', { action: 'forgot', ...v }), () => setSent(true));
  return <Frame title="Forgot your password?">{sent ? <p role="status">If that address has an account, a link is on its way. It works for 30 minutes.</p> : <form onSubmit={f.submit} noValidate>{f.note}<F label="Email"><T type="email" v={f.v.email} on={f.on('email')} autoComplete="username" /></F><button className="b b--go" disabled={f.busy}>Send me a link</button></form>}<a className="link" href="#/">Back to sign in</a></Frame>;
}
export function Reset({ token }: { token: string }) {
  const [ok, setOk] = useState(false);
  const f = useForm({ password: '' }, (v) => post('password.php', { action: 'reset', token, ...v }), () => setOk(true));
  return <Frame title="Choose a new password">{ok ? <p role="status">Your password has changed. You can sign in now.</p> : <form onSubmit={f.submit} noValidate>{f.note}<F label="New password" hint={HINT} error={f.err.password}><T type="password" v={f.v.password} on={f.on('password')} autoComplete="new-password" /></F><button className="b b--go" disabled={f.busy}>Save the password</button></form>}<a className="link" href="#/">Back to sign in</a></Frame>;
}
export function Change({ done, forced }: { done: (u: User) => void; forced: boolean }) {
  const f = useForm({ current: '', password: '' }, (v) => post('password.php', { action: 'change', ...v }), (r) => done(r.user));
  return <Frame title="Change your password" inside={!forced}>{forced && <p className="warn">Your password is temporary. Choose your own to go on.</p>}<form onSubmit={f.submit} noValidate>{f.note}<F label="Current password" error={f.err.current}><T type="password" v={f.v.current} on={f.on('current')} autoComplete="current-password" /></F><F label="New password" hint={HINT} error={f.err.password}><T type="password" v={f.v.password} on={f.on('password')} autoComplete="new-password" /></F><button className="b b--go" disabled={f.busy}>Save the password</button></form>{!forced && <a className="link" href="#/">Back</a>}</Frame>;
}
