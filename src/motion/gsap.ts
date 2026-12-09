// GSAP for the drawings that need a timeline. Nothing in the shell imports this file, so a page without a drawing does not load it.
import gsap from 'gsap';

/** The site's one ease: a quick start and a long, exact settle, no overshoot. The same curve as --slide in CSS. */
export const slide = (t: number) => 1 - Math.pow(1 - t, 3.6);
gsap.registerEase('slide', slide);
export { gsap };
