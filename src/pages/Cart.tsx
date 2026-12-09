import { getCart, saveCart, withQty } from '../cart/store';
import { useCart } from '../cart/useCart';
import { announce } from '../app/router';
import { TitleBlock } from '../components/Bits';
import { Arrow } from '../components/Icons';
import { Qty } from '../components/Qty';
import { SITE } from '../content/site';
import { money } from '../lib/money';

export const head = () => ({ title: 'Cart | AEMC Technologies', description: 'Your cart.', path: '/cart/', noindex: true });
export const Gone = ({ n }: { n: number }) => (n ? <p className="notice" role="status">{n === 1 ? 'One product is' : `${n} products are`} no longer sold online and left your cart.</p> : null);
export const NoPrices = () => <div className="unavailable"><h2>Prices are not available right now</h2><p>Your cart is kept. Try again in a moment, or call <a className="link" href={SITE.tel}>{SITE.phone}</a>.</p></div>;
export default function Cart() {
  const { lines, state, gone, subtotal } = useCart();
  const set = (slug: string, q: number) => saveCart(withQty(getCart(), slug, q));
  return (
    <>
      <div className="page-hero page-hero--tight"><div className="wrap"><TitleBlock n="01">Order</TitleBlock><h1>Cart</h1></div></div>
      <div className="wrap cart">
        <noscript><p>The cart needs JavaScript. To order, call {SITE.phone} or email {SITE.email}.</p></noscript>
        <Gone n={gone} />
        {state === 'loading' && <p className="js-only mono" role="status">Loading today’s prices…</p>}
        {state === 'failed' && <NoPrices />}
        {state === 'ready' && !lines.length && <div className="unavailable"><h2>Your cart is empty</h2><p><a className="link" href="/products/#order-online">See what you can order online</a></p></div>}
        {lines.length > 0 && (
          <>
            <ul className="cart__list">{lines.map((l) => <li key={l.slug}><div className="cart__img"><img src={l.info.image || '/icons/mark.svg'} className={l.info.image ? undefined : 'is-mark'} alt="" width="120" height="120" /></div><div className="cart__n"><h2><a href={`/product/${l.slug}/`}>{l.info.name}</a></h2><p className="mono">{money(l.unit)} each</p></div><Qty value={l.qty} onChange={(n) => set(l.slug, n)} name={l.info.name} /><p className="cart__t">{money(l.unit * l.qty)}</p><button type="button" className="link" onClick={() => { set(l.slug, 0); announce(`${l.info.name} removed from your cart.`); document.querySelector<HTMLElement>('main h1')?.focus(); }}>Remove<span className="sr-only"> {l.info.name}</span></button></li>)}</ul>
            <div className="cart__sum"><p><span>Subtotal</span><strong aria-live="polite">{money(subtotal)}</strong></p><p className="form__note">Shipping, any taxes and payment are confirmed with you before the order is final.</p><div className="btns"><a className="btn" href="/products/#order-online">Continue shopping</a><a className="btn btn--primary" href="/checkout/">Checkout<Arrow /></a></div></div>
          </>
        )}
      </div>
    </>
  );
}
