// Addresses of the rendered layers. Import it only where the canvas is used, so the list stays out of the main bundle.
const urls = import.meta.glob(['../assets/img/core/{shell-far,rear,board,detector,shell-near,frame,lens}-[12].*', '../assets/img/core/*-heat-[12].*'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const base = (file: string) => urls[`../assets/img/core/${file}`];
