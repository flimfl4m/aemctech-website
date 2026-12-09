// The admin's own small client: the CSRF token, clear errors, and what to do when the session has ended.
export interface User { id: number; name: string; email: string; role: 'owner' | 'editor'; mustChange: boolean }
export interface Res { ok: boolean; status: number; error?: string; errors?: Record<string, string>; [k: string]: any }
let csrf = '';
let ended = () => {};
export const onEnded = (f: () => void) => { ended = f; };

async function call(url: string, init?: RequestInit): Promise<Res> {
  try {
    const r = await fetch(`/api/admin/${url}`, { ...init, headers: { 'X-CSRF-Token': csrf, ...(init?.headers ?? {}) } });
    const j = await r.json().catch(() => ({ error: r.status === 413 ? 'file_too_big' : 'server' }));
    if (j.csrf) csrf = j.csrf;
    if (r.status === 401 && j.error === 'signed_out') ended();
    return { ...j, ok: r.ok && j.ok === true, status: r.status };
  } catch { return { ok: false, status: 0, error: 'network' }; }
}
export const get = (url: string) => call(url);
export const post = (url: string, body: object) => call(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
export const upload = (url: string, fields: Record<string, string | number>, file: File) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.append(k, String(v)); f.append('file', file); return call(url, { method: 'POST', body: f }); };

const TEXT: Record<string, string> = {
  network: 'No connection. Nothing was saved; try again.', server: 'The server had a problem. Try again in a moment.', origin: 'The request was refused. Reload the page and try again.', csrf: 'Your session changed. Reload the page and try again.', owner_only: 'Only an owner can do this.',
  bad_login: 'The email or password is not right.', locked: 'Too many attempts. Wait 15 minutes and try again.', bad_token: 'That setup token is not right.', already_set_up: 'The admin is already set up. Sign in instead.', bad_link: 'This link has been used or has expired. Ask for a new one.',
  not_writable: 'The website folder cannot be written to. Ask your host about its permissions.', no_gd: 'This server cannot process pictures (GD is missing). Ask your host to switch it on.', not_image: 'That is not a JPEG, PNG or WebP picture.', image_too_large: 'The picture is over 6000 pixels on one side. Make it smaller first.', file_too_big: 'The file is too big.', no_file: 'No file arrived. Choose one and try again.', not_pdf: 'That is not a PDF.', too_many: 'A product can have up to 30 pictures.',
  invalid: 'Some fields need attention.', conflict: 'Someone else changed this while you were editing.', has_products: 'This line still has products (check the Trash too). Move or delete them first.', in_trash: 'This is in the Trash. Restore it first.', not_found: 'This no longer exists.', last_owner: 'There must always be one active owner.', yourself: 'You cannot do this to your own account.',
};
export const say = (r: Res) => TEXT[r.error ?? ''] ?? 'Something went wrong. Try again.';
const FIELD: Record<string, string> = { required: 'Fill this in.', invalid: 'This is not valid.', too_short: 'This is too short.', too_long: 'This is too long.', taken: 'This is already in use.', reserved: 'The website uses this name itself. Choose another.', not_lower: 'The sale price must be lower than the price.', is_email: 'Do not use your email address.', wrong: 'This is not your current password.', same: 'Choose a different password.' };
export const fieldText = (code?: string) => (code ? FIELD[code] ?? 'Check this.' : '');
