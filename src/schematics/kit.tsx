// What every exploded drawing is made of: a view, and the points its numbers touch.
import type { ComponentType } from 'react';
import type { Pt } from './iso';
import type { Rows } from './labels';

export interface ViewProps { /** 0 assembled, 1 open */ k: number; rows?: Rows; /** the state a technology note asks for */ step: string; volt: boolean; /** makes the ids of gradients unique */ id: string; /** the part in focus, or 0 */ on: number; /** the drawing's own numbers for `step`, on their way */ q: Pose }
export type Pose = Record<string, number>;
export interface Mark { n: number; /** what it touches */ to: Pt; /** where its name stands */ b: Pt; /** where its number stands, if that is another place */ f?: Pt }
export interface Drawing { w: number; h: number; View: ComponentType<ViewProps>; /** the numbers of a state */ pose?: (step: string) => Pose; marks: (k: number, rows: Rows | undefined, q: Pose) => Mark[] }
/** One movable, lightable part. */
export const Part = ({ n, on, children }: { n: number; on: number; children: React.ReactNode }) => <g data-part={n} className={on === n ? 'is-on' : undefined}>{children}</g>;
/** A linear gradient from top to bottom (or left to right) in the drawing's own units. */
export const Grad = ({ id, x2 = 0, y2 = 1, stops }: { id: string; x2?: number; y2?: number; stops: [number, string, number?][] }) => <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>{stops.map(([o, c, a = 1], i) => <stop key={i} offset={o} style={{ stopColor: c, stopOpacity: a }} />)}</linearGradient>;
export const Glow = ({ id, color, mid = 0.35 }: { id: string; color: string; mid?: number }) => <radialGradient id={id}><stop offset="0" stopColor={color} stopOpacity="0.95" /><stop offset="0.4" stopColor={color} stopOpacity={mid} /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>;
