import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './admin.css';
import { get, onEnded, post, type User } from './api';
import { Activity, Dashboard, Enquiries, Enquiry, Order, Orders, Settings, Subscribers, Users } from './Desk';
import { Change, Forgot, Reset, Setup, SignIn } from './Door';
import { Docs, ProductEditor } from './Editor';
import { PostEditor, Posts } from './Posts';
import { Categories, Products } from './Products';
import { go, Hosts, tell, Top, usePath } from './ui';

const NAV: [string, string, boolean?][] = [['/', 'Dashboard'], ['/orders', 'Orders'], ['/enquiries', 'Enquiries'], ['/products', 'Products'], ['/lines', 'Product lines'], ['/news', 'News'], ['/documents', 'Documents'], ['/subscribers', 'Subscribers', true], ['/users', 'Users', true], ['/settings', 'Settings', true], ['/activity', 'Activity']];

function Screen({ path, me, setMe }: { path: string; me: User; setMe: (u: User) => void }) {
  const [, a, b] = path.split('/');
  const owner = me.role === 'owner';
  switch (a) {
    case '': return <Dashboard />;
    case 'orders': return b ? <Order key={b} id={b} /> : <Orders />;
    case 'enquiries': return b ? <Enquiry key={b} id={b} /> : <Enquiries />;
    case 'products': return b && b !== 'trash' ? <ProductEditor key={b} id={b} /> : <Products key={b ?? ''} me={me} trash={b === 'trash'} />;
    case 'lines': return <Categories />;
    case 'news': return b && b !== 'trash' ? <PostEditor key={b} id={b} /> : <Posts key={b ?? ''} me={me} trash={b === 'trash'} />;
    case 'documents': return <><Top title="Documents for the whole site" /><Docs query="" fields={{}} /></>;
    case 'activity': return <Activity />;
    case 'password': return <Change forced={false} done={(u) => { setMe(u); tell('Your password has changed.'); go('/'); }} />;
    case 'subscribers': if (owner) return <Subscribers />; break;
    case 'users': if (owner) return <Users me={me} />; break;
    case 'settings': if (owner) return <Settings />; break;
  }
  return <Top title="Not found" />;
}

function App() {
  const path = usePath();
  const [me, setMe] = useState<User | null | undefined>(undefined), [setup, setSetup] = useState(false), [down, setDown] = useState(false), [count, setCount] = useState({ orders: 0, enquiries: 0 });
  useEffect(() => { onEnded(() => setMe((u) => { if (u) tell('You have been signed out. Sign in to go on.', true); return null; })); get('session.php').then((r) => { if (!r.ok) { setDown(true); return; } setMe(r.user); setSetup(!!r.setup); }); }, []);
  useEffect(() => { if (me && !me.mustChange) get('dashboard.php').then((r) => { if (r.ok) setCount({ orders: r.orders.new, enquiries: r.enquiries.new }); }); }, [me, path]);
  useEffect(() => { if (me) document.querySelector<HTMLElement>('.main h1')?.focus({ preventScroll: true }); scrollTo(0, 0); }, [path, me]);
  if (down) return <div className="door"><main><h1>The admin is not available</h1><p>The server or its database did not answer. Try again in a few minutes.</p></main></div>;
  if (me === undefined) return null;
  if (!me) {
    const token = /^\/reset\/([0-9a-f]{64})$/.exec(path)?.[1];
    return setup ? <Setup done={(u) => { setSetup(false); setMe(u); go('/'); }} /> : token ? <Reset token={token} /> : path === '/forgot' ? <Forgot /> : <SignIn done={setMe} />;
  }
  if (me.mustChange) return <Change forced done={setMe} />;
  const at = `/${path.split('/')[1]}`;
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('.main h1')?.focus(); }}>Skip to content</a>
      <div className="side"><header><img src="/icons/mark.svg" alt="" />AEMC admin</header>
        <nav aria-label="Admin">{NAV.filter((n) => !n[2] || me.role === 'owner').map(([to, t]) => { const n = to === '/orders' ? count.orders : to === '/enquiries' ? count.enquiries : 0; return <a key={to} href={`#${to}`} aria-current={at === to ? 'page' : undefined}>{t}{n > 0 && <b>{n}<span className="sr-only"> new</span></b>}</a>; })}</nav>
        <footer><span>{me.name}</span><a href="/" target="_blank" rel="noopener">View website</a><a href="#/password">Password</a><button type="button" onClick={async () => { await post('session.php', { action: 'logout' }); setMe(null); go('/'); }}>Sign out</button></footer></div>
      <main id="main" className="main"><Screen path={path} me={me} setMe={setMe} /></main>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /><Hosts /></StrictMode>);
