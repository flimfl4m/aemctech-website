import type { ReactNode } from 'react';
import { Arrow } from './Icons';

export { Closing, Closing as CtaBand } from './Closing';
/** No-break spaces inside figures ("640 × 480", "12 µm", "21 × 21 × 19 mm", "1× – 8×") and a no-break hyphen in "Wi-Fi" and "two-year". */
export const nb = (s: string) => s.replace(/(?<=[\d×.″°]) (?=[×–x] ?\d|(?:mm|cm|µm|μm|g|kg|nm|Hz|fps|MP|mK|V|mW|W|GB|MB|ppi)\b)|(?<=[\d×°] ?[×–x]) (?=\d)/g, ' ').replace(/(?<=\bWi)-(?=Fi\b)|(?<=\btwo)-(?=year\b)/g, '‑');
export const Go = ({ href, children }: { href: string; children: ReactNode }) => <a className="go link--tap" href={href}>{children}<Arrow /></a>;
/** The head of a page on paper: its name left, the lead and any button right. `crumb` is the small line above, such as a link back or a date. */
export const PageHead = ({ title, lead, actions, crumb }: { title: ReactNode; lead?: ReactNode; actions?: ReactNode; crumb?: ReactNode }) => (
  <header className="page-head"><div className="wrap page-head__in"><div>{crumb && <p className="crumb">{crumb}</p>}<h1>{title}</h1></div>{(lead || actions) && <div className="page-head__r">{lead && <p className="lead">{lead}</p>}{actions && <div className="btns">{actions}</div>}</div>}</div></header>
);
/** Real figures as headlines: [value, what it is]. */
export const Figures = ({ items, className = '' }: { items: readonly (readonly [string, string])[]; className?: string }) => <dl className={`figures ${className}`}>{items.map(([v, k]) => <div key={k}><dt>{k}</dt><dd>{nb(v)}</dd></div>)}</dl>;
/** Was the index line above a heading ("02 / Products"). Pages not yet rewritten still call it; it prints nothing. */
export const TitleBlock: (p: { n?: string; children?: ReactNode }) => ReactNode = () => null;
