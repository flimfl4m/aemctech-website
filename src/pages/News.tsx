import { TitleBlock } from '../components/Bits';
import { Slot } from '../components/Islands';
import { SITE } from '../content/site';
import type { NewsData, PageProps } from '../lib/types';

export const head = () => ({ title: 'News & Insights | AEMC Technologies', description: 'Read the latest news and insights from AEMC Technologies. Stay informed about our innovations, projects, and industry trends.', path: '/news/' });
export default function News({ data }: PageProps<NewsData | null>) {
  return <><div className="page-hero"><div className="wrap"><TitleBlock n="05">News</TitleBlock><h1>News</h1></div></div><div className="wrap pb-24">{data ? <Slot name="list" html={data.listHtml} /> : <div className="unavailable"><h2>News is not available right now</h2><p>Please call <a className="link" href={SITE.tel}>{SITE.phone}</a> or email <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p></div>}</div></>;
}
