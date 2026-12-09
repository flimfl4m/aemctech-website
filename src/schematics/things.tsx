// What the working drawings share: a signal that can run, and words.
import type { CSSProperties, ReactNode } from 'react';

/** A connection: a quiet line, and on it a packet that runs while the drawing is alive. */
export const Link = ({ d, i = 0, back = false, className = '' }: { d: string; i?: number; back?: boolean; className?: string }) => <g className={`link-l ${className}`}><path className="link-b" d={d} /><path className={`run${back ? ' run--back' : ''}`} pathLength={1} style={{ '--i': i } as CSSProperties} d={d} /></g>;
/** A word on a drawing: real text at its own size, however small the drawing is. x and y in percent; `small`, where it stands instead on a drawing narrower than 28rem (drawings.css). */
export const Tag = ({ x, y, small, children, className = '' }: { x: number; y: number; small?: { x: number; y: number }; children: ReactNode; className?: string }) => (
  <span className={`tag-l${small ? ' tag-l--two' : ''} ${className}`} style={small ? ({ '--x': `${x}%`, '--y': `${y}%`, '--xs': `${small.x}%`, '--ys': `${small.y}%` } as CSSProperties) : { left: `${x}%`, top: `${y}%` }}>{children}</span>
);
