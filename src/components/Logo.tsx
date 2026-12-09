// Traced from the 200 x 124 px original logo. Replace it with the vector file when there is one.
export const MARK = (navy: string) => (
  <>
    <path fill={navy} d="M98 0v33.5L67.500 60.500zM110 36l15.500 3.500L111 69.500h-1z" />
    <path fill="#2080C0" d="M100 13.700L139 37l-1 1h-13l-13-3.500-12-5.200zM90 47h15.500l3.500 3.500-.5 3-4.500 2.200L94 59l-30 8.500 16-14z" />
    <path fill="#F8A800" d="M99 35h10v10H99z" />
  </>
);
export function Wordmark({ ink }: { ink: string }) {
  return (
    <>
      <path fill={ink} d="M6 100L27.500 71H37l18.500 29h-11l-7-11-6.500-8.400L18 100zM56 71h35l4 8H56zM61 83h29l-3.500 6H65zM56 90h5.500l3.500 1.300h30v8.700H56zM96 71h11l13.600 14L134 71h11v29h-10V82.700L120.600 96.200 106 82.700V100H96zM155 71h36l-6 8h-25q-3 0-3 2.500v7q0 2.800 3 2.800h27.500L194 100h-39q-8.700 0-8.700-8V79q0-8 8.700-8z" />
      <path fill="#00A9DA" d="M34 83h23.500l3.500 6H37.500z" />
    </>
  );
}
const T: [number, string][] = [
  [17, 'M0 0h9v2.600H5.800V10H3.200V2.600H0z'], [32, 'M0 0h8v2.300H2.700v1.600h5v2.200h-5v1.600H8V10H0z'], [45.5, 'M9.500 0v2.500H3.800Q2.700 2.500 2.700 3.600v2.800q0 1.100 1.100 1.100h5.700V10H3.200Q0 10 0 7V3Q0 0 3.200 0z'],
  [60, 'M0 0h2.700v3.800h4.600V0H10v10H7.300V6.200H2.700V10H0z'], [76, 'M0 0h2.600l3.900 5.700V0H9v10H6.500L2.500 4.200V10H0z'], [91, 'M3 0h3q3 0 3 3v4q0 3-3 3H3Q0 10 0 7V3q0-3 3-3zm.7 2.500Q2.700 2.500 2.700 3.500v3q0 1 1 1h1.600q1 0 1-1v-3q0-1-1-1z'],
  [106, 'M0 0h2.700v7.500H8V10H0z'], [120, 'M3 0h3q3 0 3 3v4q0 3-3 3H3Q0 10 0 7V3q0-3 3-3zm.7 2.500Q2.700 2.500 2.700 3.500v3q0 1 1 1h1.600q1 0 1-1v-3q0-1-1-1z'],
  [135, 'M9 0v2.500H3.800Q2.700 2.500 2.700 3.600v2.800q0 1.100 1.100 1.100h2.700V6.200H4.800V4.200H9V10H3.200Q0 10 0 7V3Q0 0 3.200 0z'], [150, 'M0 0h2.800v10H0z'], [159, 'M0 0h8v2.300H2.700v1.600h5v2.200h-5v1.600H8V10H0z'],
  [173, 'M9 0v2.400H3.400q-.8 0-.8.700t.8.700h3Q9 3.800 9 6.800q0 3.200-2.800 3.200H0V7.600h5.700q.8 0 .8-.700t-.8-.700h-3Q0 6.200 0 3.100 0 0 2.800 0z'],
];
/** The full lockup, or `flat`: the mark beside the wordmark, for the header. */
export function Logo({ reversed = false, flat = false }: { reversed?: boolean; flat?: boolean }) {
  const ink = reversed ? '#FFFFFF' : flat ? 'currentColor' : '#0A1830';
  if (flat) {
    return (
      <svg viewBox="-4 -1 214 56" role="img" aria-label="AEMC Technologies">
        <g transform="translate(-45 3) scale(.64)">{MARK(ink)}</g>
        <g transform="translate(53 -38) scale(.8)"><Wordmark ink={ink} /></g>
        <g transform="translate(53 -38.500) scale(.8)" fill={ink}>{T.map(([x, d], i) => <path key={i} transform={`translate(${x} 104)`} d={d} />)}</g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 116" role="img" aria-label="AEMC Technologies">
      {MARK(ink)}<Wordmark ink={ink} />
      <g fill={ink}>{T.map(([x, d], i) => <path key={i} transform={`translate(${x} 104)`} d={d} />)}</g>
    </svg>
  );
}
