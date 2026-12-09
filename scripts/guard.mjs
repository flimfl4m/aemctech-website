// The first script of every page. decide() is pure, so a unit test covers it.
export function decide(path, own, known) {
  var p = path.replace(/\/index\.html$/, '/');
  if (p.slice(-1) !== '/') p += '/';
  if (p === own) return { path: p, act: 'ok' };
  if (/^\/product\/[^/]+\/$/.test(p)) return { path: p, act: 'fallback' };
  var m = /^\/([^/]+)\/$/.exec(p);
  if (m && known.indexOf(m[1]) < 0 && m[1].indexOf('.') < 0) return { path: p, act: 'fallback' };
  return { path: p, act: '404' };
}
/** The classes of <html> for the first paint. `stage`: motion is welcome, so the home film may take its tall layout at once, not at hydration.
 *  `deep`: a reload far down the page, so the header starts out of the way, as it was. */
export function classes(calm, saving, state) {
  return ' js head-in' + (calm || saving ? '' : ' stage') + (state && state.y > 160 ? ' deep' : '');
}
const flat = (f) => f.toString().replace(/\n\s*/g, '');
/** Also heals a page whose hashed files are gone (between an upload and the publisher's sync): sync, then reload once. */
export const guardSource = (known) =>
  `(function(d,l,s){var h=d.documentElement,k=${JSON.stringify(known)},c=navigator.connection,r=(${flat(decide)})(l.pathname,h.getAttribute('data-path'),k);`
  + `h.className+=(${flat(classes)})(matchMedia('(prefers-reduced-motion: reduce)').matches,c&&c.saveData,history.state);`
  + `if(r.path!==l.pathname)history.replaceState(history.state,'',r.path+l.search+l.hash);if(r.act==='fallback')h.className+=' is-fallback';if(r.act==='404')l.replace('/404/');`
  + `addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&!s.getItem('aemc-heal')){s.setItem('aemc-heal','1');fetch('/api/sync.php').finally(function(){l.reload()})}},true)`
  + `})(document,location,sessionStorage)`;
