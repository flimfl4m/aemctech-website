import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { SITE } from '../content/site';
import { post, type PostResult } from '../lib/api';
import { glide, motionOk } from '../motion/core';
import { Tick } from './Icons';

export const TOPICS = [['engineering', 'Engineering'], ['automotive', 'Automotive'], ['odm-oem', 'ODM and OEM products'], ['technology', 'Technology advancement'], ['products', 'Products'], ['other', 'Other']] as const;
const MSG: Record<string, Record<string, string>> = {
  name: { required: 'Enter your name.', too_short: 'Enter your full name.', invalid: 'Use letters only, on one line.' }, email: { required: 'Enter your email address.', invalid: 'Use a form like name@company.com.' },
  phone: { required: 'Enter your phone number.', invalid: 'Use a form like +1 602 555 0100.' }, topic: { required: 'Choose a question type.' }, message: { required: 'Write a short message.', too_short: 'Write at least 10 characters.' },
  consent: { required: 'Tick this box so that we can answer you.' }, address1: { required: 'Enter the street address.' }, city: { required: 'Enter the city.' }, region: { required: 'Enter the state or region.' }, postal_code: { required: 'Enter the ZIP or postal code.' }, country: { required: 'Choose a country.' },
};
export const message = (f: string, code: string) => MSG[f]?.[code] ?? (code === 'too_long' ? 'This is too long.' : code === 'too_short' ? 'This is too short.' : 'Check this field.');

/** The same rules the server applies (private/lib/Forms.php). */
export function validate(v: Record<string, string>, need: string[]): Record<string, string> {
  const e: Record<string, string> = {};
  for (const f of need) if (!(v[f] ?? '').trim()) e[f] = 'required';
  if (!e.name && 'name' in v && v.name.trim().length < 2) e.name = 'too_short';
  if (!e.email && 'email' in v && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(v.email.trim())) e.email = 'invalid';
  if (!e.phone && v.phone?.trim() && (!/^[0-9+(). /x-]+$/i.test(v.phone.trim()) || (v.phone.match(/[0-9]/g) ?? []).length < 6)) e.phone = 'invalid';
  if (!e.message && need.includes('message') && v.message.trim().length < 10) e.message = 'too_short';
  return e;
}

/** Validate on submit, send, keep everything typed on failure, announce the result. An error goes as soon as its field is right. */
export function useForm(url: string, need: string[], extra: () => object, onResult?: (r: PostResult) => boolean | void) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'busy' | 'fail' | 'done'>('idle');
  const [reason, setReason] = useState('');
  const [tries, setTries] = useState(0);
  const t0 = useRef(0);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { t0.current = performance.now(); }, []);
  const values = () => Object.fromEntries([...new FormData(form.current!)].map(([k, v]) => [k, String(v)]));
  // The page glides to the first wrong field, and only if it is not already in view.
  const focusFirst = (e: Record<string, string>) => requestAnimationFrame(() => {
    const el = [...(form.current?.elements ?? [])].find((x) => (x as HTMLInputElement).name in e) as HTMLElement | undefined;
    if (!el) return;
    el.focus({ preventScroll: true });
    const r = el.getBoundingClientRect();
    if (r.top < 110 || r.bottom > innerHeight - 40) { const y = Math.max(0, r.top + scrollY - 150); glide(() => y); }
  });
  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (state === 'busy' || state === 'done') return;
    const v = values();
    const e = validate(v, need);
    setErrors(e);
    if (Object.keys(e).length) { setState('idle'); focusFirst(e); return; }
    setState('busy');
    // The server refuses a form filled in under three seconds; autofill can be that quick, so wait it out.
    const wait = 3100 - (performance.now() - t0.current);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const r = await post(url, { ...v, ...extra(), page: location.pathname, _elapsed: Math.round(performance.now() - t0.current) });
    if (onResult?.(r)) { setState('idle'); return; }
    if (r.ok) { setState('done'); return; }
    if (r.status === 422 && r.errors) { const shown = Object.fromEntries(Object.entries(r.errors).filter(([k]) => form.current?.elements.namedItem(k))); setErrors(shown); if (Object.keys(shown).length) { setState('idle'); focusFirst(shown); return; } }
    setReason(r.status === 429 ? 'You have sent several messages in a short time. Please wait a few minutes, or reach us directly:' : 'Your message was not sent, and nothing you typed is lost. Try again, or reach us directly:');
    setState('fail'); setTries((n) => n + 1);
  };
  // Typing never adds an error. It drops or changes the ones already shown.
  const check = () => { if (!Object.keys(errors).length) return; const now = validate(values(), need); setErrors(Object.fromEntries(Object.keys(errors).filter((k) => now[k]).map((k) => [k, now[k]]))); };
  return { errors, state, reason, tries, form, props: { ref: form, onSubmit: submit, onInput: check, noValidate: true, method: 'post', action: url } as const };
}

/** A label, its control and a place for one line of error that is always there, so a message never moves the form. */
export function Field({ name, label, error, optional, children, className = '' }: { name: string; label: ReactNode; error?: string; optional?: boolean; className?: string; children: (p: { id: string; name: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}{optional && <span> (optional)</span>}</label>
      <span className="field__box">{children({ id, name, ...(error ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-e` } : {}) })}</span>
      {error && <p className="field__err" id={`${id}-e`}>{message(name, error)}</p>}
    </div>
  );
}
export function Consent({ error, children }: { error?: string; children: ReactNode }) {
  const id = useId();
  return <div className="field check"><input id={id} type="checkbox" name="consent" value="1" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} /><label htmlFor={id}>{children}</label>{error && <p className="field__err" id={`${id}-e`}>{message('consent', error)}</p>}</div>;
}
/** "Check 3 fields", counting down as they are put right. Stands beside the button. */
export const Count = ({ errors }: { errors: Record<string, string> }) => { const n = Object.keys(errors).length; return <p className="form__count" role="status">{n ? `Check ${n} ${n === 1 ? 'field' : 'fields'}` : ''}</p>; };
export const Honeypot = () => <div className="hp" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>;
/** It stays enabled while the form is on its way, so the keyboard's focus stays on it, ready to try again if sending fails. useForm ignores a second press. */
const Send = ({ busy, small, children }: { busy: boolean; small?: boolean; children: ReactNode }) => <button type="submit" className={`btn ${small ? 'btn--small' : 'btn--primary'}`} aria-disabled={busy || undefined}>{busy ? 'Sending…' : children}</button>;
/** Under the button, where the eye already is. It stays until a message has gone, also while the next try is on its way. */
export const Fail = ({ reason }: { reason: string }) => <div className="form__fail" role="alert">{reason} <a href={SITE.tel}>{SITE.phone}</a> or <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</div>;
export function Done({ title, children }: { title: string; children: ReactNode }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { r.current?.focus({ preventScroll: true }); }, []);
  return <div className="form__done" ref={r} tabIndex={-1} role="status"><Tick /><h3>{title}</h3>{children}</div>;
}
/** Sent. A card that fits on the screen keeps the message in its middle, a composed state of the card. A taller one (a phone) has it at its foot, where the button
 *  was and the eye is; then the page glides on until it stands near the top, so the room the form leaves goes up out of sight and what follows comes into view.
 *  Only the scroll moves, never the layout. Runs before the message is first painted, so it never changes place. */
function place(box: HTMLElement) {
  const card = (box.closest('.sheet') ?? box).getBoundingClientRect(), head = document.querySelector<HTMLElement>('.head')?.offsetHeight ?? 0;
  const fits = card.height <= innerHeight - head - 48;
  box.dataset.at = fits ? 'mid' : 'foot';
  if (fits) return undefined;
  const wait = setTimeout(() => {
    const r = box.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) return;
    const to = r.bottom + scrollY - (box.lastElementChild as HTMLElement).offsetHeight - (document.documentElement.classList.contains('head-in') ? head : 0) - 24;
    if (to > scrollY + 2) glide(() => to);
  }, motionOk() ? 420 : 0);
  return () => clearTimeout(wait);
}
/** A form and the message that takes its place. The form keeps its room, so nothing below it ever moves: not for an error, a failure or the message. */
export function Swap({ done, message: said, children }: { done: boolean; message: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => (done ? place(box.current!) : undefined), [done]);
  return <div ref={box} className={`swap${done ? ' is-done' : ''}`}><div className="swap__form" inert={done}>{children}</div>{done && said}</div>;
}
export const Direct = () => <p className="no-js-only">Call <a className="link" href={SITE.tel}>{SITE.phone}</a> or email <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>;

export function EnquiryForm({ product }: { product?: { slug: string; name: string } }) {
  const quote = !!product;
  const need = ['name', 'email', ...(quote ? [] : ['topic']), 'message', 'consent'];
  const { errors, state, reason, tries, form, props } = useForm('/api/enquiry.php', need, () => (quote ? { form: 'quote', product: product!.slug } : { form: 'contact' }));
  useEffect(() => {
    const t = new URLSearchParams(location.search).get('topic');
    const s = form.current?.elements.namedItem('topic') as HTMLSelectElement | null;
    if (t && s && TOPICS.some(([k]) => k === t)) s.value = t;
  }, [form]);
  return (
    <Swap done={state === 'done'} message={<Done title="Thank you. Your message is with us."><p>We will answer at the email address you gave. For anything urgent, call <a className="link" href={SITE.tel}>{SITE.phone}</a>.</p></Done>}>
      <Direct />
      <form className="form js-only" {...props} aria-label={quote ? `Request a quote for ${product!.name}` : 'Contact form'}>
        {quote && <p>Product: <strong>{product!.name}</strong></p>}
        <div className="form__row form__row--2">
          <Field name="name" label="Full Name" error={errors.name}>{(p) => <input {...p} autoComplete="name" maxLength={100} required />}</Field>
          <Field name="email" label="Email" error={errors.email}>{(p) => <input {...p} type="email" autoComplete="email" maxLength={190} required />}</Field>
        </div>
        <div className={`form__row${quote ? '' : ' form__row--2'}`}>
          <Field name="phone" label="Phone" optional error={errors.phone}>{(p) => <input {...p} type="tel" autoComplete="tel" maxLength={40} />}</Field>
          {!quote && <Field name="topic" label="Question Type" error={errors.topic}>{(p) => <select {...p} defaultValue="" required><option value="" disabled>Choose one</option>{TOPICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}</Field>}
        </div>
        <Field name="message" label="Message" error={errors.message}>{(p) => <textarea {...p} maxLength={5000} required />}</Field>
        <Consent error={errors.consent}>AEMC Technologies may use these details to answer my inquiry, and only for that.</Consent>
        <Honeypot />
        <div className="form__send"><Send busy={state === 'busy' || state === 'done'}>Send</Send><Count errors={errors} /></div>
        {reason && <Fail key={tries} reason={reason} />}
      </form>
    </Swap>
  );
}

export function NewsletterForm() {
  const { errors, state, reason, tries, props } = useForm('/api/newsletter.php', ['email', 'consent'], () => ({}));
  return (
    <Swap done={state === 'done'} message={<Done title="Thank you."><p>If this address is new to the list, a confirmation is on its way to it.</p></Done>}>
      <p className="no-js-only">Email <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a> to subscribe.</p>
      <form className="form form--news js-only" {...props} aria-label="Newsletter">
        <Field name="email" label="Email" error={errors.email}>{(p) => <input {...p} type="email" autoComplete="email" maxLength={190} required />}</Field>
        <Consent error={errors.consent}>Send me AEMC Technologies news. I can unsubscribe at any time.</Consent>
        <Honeypot />
        <div className="form__send"><Send busy={state === 'busy' || state === 'done'} small>Subscribe</Send></div>
        {reason && <Fail key={tries} reason={reason} />}
      </form>
    </Swap>
  );
}
