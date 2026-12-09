import { useRef } from 'react';
import { CtaBand, Go } from '../components/Bits';
import { Slot, useIslands, VideoFacade } from '../components/Islands';
import type { PageProps, PostData } from '../lib/types';

export default function Post({ data: p }: PageProps<PostData>) {
  const ref = useRef<HTMLElement>(null);
  const island = useIslands(ref, p.slug);
  return (
    <>
      <article ref={ref}>
        <div className="page-hero"><div className="wrap"><p className="crumb"><a href="/news/">News</a><time dateTime={p.iso}>{p.date}</time></p><h1 className="post-h1">{p.title}</h1></div></div>
        <div className="wrap post"><Slot name="cover" html={p.coverHtml} /><Slot name="body" html={p.bodyHtml} /><Go href="/news/">All news</Go></div>
        {island('video', (el) => <VideoFacade url={el.dataset.url!} title={el.dataset.title!} />)}
      </article>
      <CtaBand />
    </>
  );
}
