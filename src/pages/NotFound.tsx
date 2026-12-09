import { LINES } from '../content/nav';
export const head = () => ({ title: 'Page not found | AEMC Technologies', description: 'This page does not exist.', path: '/404/', noindex: true });
export default function NotFound() {
  return <div className="page-hero nf"><div className="wrap"><p className="crumb"><b>404</b></p><h1>This part is missing</h1><p className="lead">The page you asked for is not here. It may have moved, or the address may have a typing error.</p><div className="btns mt-8"><a className="btn btn--primary" href="/">Home</a><a className="btn" href="/contact-us/">Contact Us</a></div><ul className="jump">{LINES.map((l) => <li key={l.slug}><a href={`/products/#${l.slug}`}>{l.name}</a></li>)}</ul></div></div>;
}
