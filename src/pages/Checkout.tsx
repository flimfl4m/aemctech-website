import { useState } from 'react';
import { saveCart } from '../cart/store';
import { useCart } from '../cart/useCart';
import { TitleBlock } from '../components/Bits';
import { Consent, Count, Done, Fail, Field, Honeypot, useForm } from '../components/Forms';
import { COUNTRIES } from '../content/countries';
import { SITE } from '../content/site';
import { money } from '../lib/money';
import { Gone, NoPrices } from './Cart';

export const head = () => ({ title: 'Checkout | AEMC Technologies', description: 'Place an order request.', path: '/checkout/', noindex: true });
const NOTICE = 'This is an order request. Nothing is charged now. AEMC Technologies will confirm availability, shipping, any taxes and payment with you before the order is final.';
interface Placed { number: string; items: { name: string; quantity: number; line_total_cents: number }[]; subtotal_cents: number }

export default function Checkout() {
  const { lines, state, gone, subtotal, reload } = useCart();
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [changed, setChanged] = useState('');
  const f = useForm('/api/order.php', ['name', 'email', 'phone', 'address1', 'city', 'region', 'postal_code', 'country', 'consent'],
    () => ({ items: lines.map((l) => ({ slug: l.slug, qty: l.qty })), expected_subtotal_cents: subtotal }),
    (r) => {
      setChanged('');
      if (r.ok) { setPlaced(r as unknown as Placed); saveCart({}); return true; }
      if (r.status === 409) { reload(); setChanged(r.error === 'price_changed' ? 'A price has changed since you opened this page. Check the new total, then place the order request again.' : 'Something in your cart is no longer sold online. Check the order, then try again.'); return true; }
    });
  const text = (name: string, label: string, auto: string, opt = false, max = 150, type = 'text') => <Field name={name} label={label} optional={opt} error={f.errors[name]}>{(p) => <input {...p} type={type} autoComplete={auto} maxLength={max} required={!opt} />}</Field>;
  return (
    <>
      <div className="page-hero page-hero--tight"><div className="wrap"><TitleBlock n="02">Order</TitleBlock><h1>Checkout</h1></div></div>
      <div className="wrap cart">
        <noscript><p>Checkout needs JavaScript. To order, call {SITE.phone} or email {SITE.email}.</p></noscript>
        {placed ? (
          <Done title={`Order request ${placed.number} received`}>
            <p>Thank you. A copy is on its way to your email address.</p>
            <ul className="sum my-5">{placed.items.map((i) => <li key={i.name}><span>{i.quantity} × {i.name}</span><b>{money(i.line_total_cents)}</b></li>)}<li><span>Subtotal</span><b>{money(placed.subtotal_cents)}</b></li></ul>
            <p>Nothing has been charged. We will contact you to confirm availability, shipping, any taxes and payment. Questions? Call <a className="link" href={SITE.tel}>{SITE.phone}</a> or email <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
          </Done>
        ) : state === 'failed' ? <NoPrices /> : state === 'loading' ? <p className="js-only mono" role="status">Loading your order…</p> : !lines.length ? <><Gone n={gone} /><div className="unavailable"><h2>Your cart is empty</h2><p><a className="link" href="/products/#order-online">See what you can order online</a></p></div></> : (
          <div className="checkout">
            <form className="form" {...f.props} aria-label="Order request">
              <div className="form__row form__row--2">{text('name', 'Full Name', 'name', false, 100)}{text('company', 'Company', 'organization', true, 120)}</div>
              <div className="form__row form__row--2">{text('email', 'Email', 'email', false, 190, 'email')}{text('phone', 'Phone', 'tel', false, 40, 'tel')}</div>
              {text('address1', 'Street address', 'address-line1')}
              {text('address2', 'Apartment, suite, unit', 'address-line2', true)}
              <div className="form__row form__row--2">{text('city', 'City', 'address-level2', false, 100)}{text('region', 'State or region', 'address-level1', false, 100)}</div>
              <div className="form__row form__row--2">{text('postal_code', 'ZIP or postal code', 'postal-code', false, 20)}<Field name="country" label="Country" error={f.errors.country}>{(p) => <select {...p} defaultValue="US" autoComplete="country">{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>}</Field></div>
              <Field name="notes" label="Notes" optional error={f.errors.notes}>{(p) => <textarea {...p} maxLength={2000} />}</Field>
              <Consent error={f.errors.consent}>AEMC Technologies may use these details to handle my order request.</Consent>
              <Honeypot />
              {changed && <div className="form__fail" role="alert">{changed}</div>}
              {f.state === 'fail' && <Fail reason={f.reason.replace('message was', 'order request was')} />}
              <p className="order-note">{NOTICE}</p>
              <div className="form__send"><button type="submit" className="btn btn--primary" disabled={f.state === 'busy'}>{f.state === 'busy' ? 'Sending…' : 'Place order request'}</button><Count errors={f.errors} /></div>
            </form>
            <aside className="checkout__sum" aria-labelledby="sum"><Gone n={gone} /><h2 id="sum">Your order</h2><ul className="sum">{lines.map((l) => <li key={l.slug}><span>{l.qty} × {l.info.name}</span><b>{money(l.unit * l.qty)}</b></li>)}<li><span>Subtotal</span><b>{money(subtotal)}</b></li></ul><a className="link link--tap" href="/cart/">Change the cart</a></aside>
          </div>
        )}
      </div>
    </>
  );
}
