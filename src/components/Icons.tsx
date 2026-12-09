// Every icon is drawn here, in one line weight.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true } as const;
export const Arrow = () => <svg className="arrow" viewBox="0 0 28 14" {...P}><path d="M0 7h26M20 1l6 6-6 6" /></svg>;
export const Chevron = () => <svg viewBox="0 0 12 8" {...P}><path d="M1 1.5l5 5 5-5" /></svg>;
export const Cart = () => <svg viewBox="0 0 24 24" {...P}><path d="M2 4h3.5l2.6 11.5h10.6L21 7.5H6.4" /><path d="M8.5 18.5h2v2h-2zM16 18.5h2v2h-2z" /></svg>;
export const Phone = () => <svg viewBox="0 0 24 24" {...P}><path d="M4 3h5l1.8 5-2.6 1.9a13 13 0 0 0 5.9 5.9L16 13.2l5 1.8v5c-9.5 1.200-18.200-7.500-17-17z" /></svg>;
export const Close = () => <svg viewBox="0 0 24 24" {...P}><path d="M4 4l16 16M20 4L4 20" /></svg>;
export const Play = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 4l13 8-13 8z" /></svg>;
export const Check = () => <svg viewBox="0 0 24 24" width="18" {...P} strokeWidth={2.4}><path d="M4 12.500l5.500 5.500L20 6.500" /></svg>;
export const Code = () => <svg viewBox="0 0 40 30" {...P}><path d="M13 8l-7 7 7 7M27 8l7 7-7 7M23 5l-6 20" /></svg>;
export const Tick = () => <svg className="tick" viewBox="0 0 40 40" {...P} strokeWidth={3}><path pathLength={1} d="M9 21l8 8 15-17" /></svg>;
export const Cube = () => <svg viewBox="0 0 24 24" width="20" {...P}><path d="M12 2.500l8.500 4.750v9.500L12 21.500l-8.500-4.750v-9.500zM3.500 7.250L12 12l8.500-4.750M12 12v9.500" /></svg>;
export const Social = ({ name }: { name: string }) => (
  <svg viewBox="0 0 24 24" {...P}>
    {name === 'facebook' && <path d="M15.500 3H13.500a3.500 3.500 0 0 0-3.500 3.500V21M6.500 12h8" />}
    {name === 'linkedin' && <path d="M5 9.500V20M5 4.500v1.500M10 20V9.500M10 14a4 4 0 0 1 8.500 0v6" />}
    {name === 'x' && <path d="M4 4l16 16M20 4L4 20" />}
    {name === 'google' && <path d="M20 12h-8M20 12a8 8 0 1 1-2.500-5.800" />}
  </svg>
);
