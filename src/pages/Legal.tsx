import { LEGAL } from '../content/legal';
import { markdown } from '../lib/markdown';
import type { PageProps } from '../lib/types';
const of = (path: string) => LEGAL.find((l) => l.path === path)!;
export const head = (path: string) => ({ title: `${of(path).name} | AEMC Technologies`, description: `${of(path).name} of AEMC Technologies.`, path });
export default function Legal({ path }: PageProps) { return <><div className="page-hero page-hero--tight"><div className="wrap"><h1>{of(path).name}</h1></div></div><div className="wrap pb-24 pub-prose" dangerouslySetInnerHTML={{ __html: markdown(of(path).md, 'product') }} /></>; }
