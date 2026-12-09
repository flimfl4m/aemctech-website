import { useEffect, useState } from 'react';
import { getNews } from '../lib/api';
import type { PostCard } from '../lib/types';

/** The whole cover, whatever its shape, on a soft copy of itself: covers carry words, so none is ever cropped. */
const Cover = ({ p, sizes }: { p: PostCard; sizes: string }) => <div className="nw__cover">{p.image && <><img src={p.image.src} alt="" loading="lazy" aria-hidden="true" /><img src={p.image.src} srcSet={p.image.srcset} sizes={sizes} width={p.image.width} height={p.image.height} alt="" loading="lazy" /></>}</div>;

/** The three latest posts, the newest large. They load into places that are already there. */
export function News() {
  const [posts, setPosts] = useState<PostCard[] | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => { getNews().then((n) => setPosts(n.latest), () => setFailed(true)); }, []);
  const link = <>Read the latest from AEMC Technologies on the <a className="link" href="/news/">news page</a>.</>;
  if (failed || posts?.length === 0) return <p className="lead">{link}</p>;
  return (
    <><p className="lead no-js-only">{link}</p>
    <ul className="nw js-only" aria-busy={!posts}>{[0, 1, 2].map((i) => { const p = posts?.[i]; return (
      <li key={i} className="nw__i" data-reveal hidden={!!posts && !p}>{p ? <><Cover p={p} sizes={i ? '(min-width: 64rem) 18vw, 92vw' : '(min-width: 64rem) 52vw, 92vw'} /><div className="nw__text"><p className="small"><time dateTime={p.iso}>{p.date}</time></p><h3><a href={`/${p.slug}/`}>{p.title}</a></h3></div></> : <><div className="nw__cover" /><div className="nw__text" /></>}</li>
    ); })}</ul></>
  );
}
