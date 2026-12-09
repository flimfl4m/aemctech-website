import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { announce } from '../app/router';
import { addToCart, countCart, getCart, MAX_QTY, serverCart, subscribeCart } from '../cart/store';
import { SITE } from '../content/site';
import { Check } from './Icons';
import { Qty } from './Qty';

/** Quantity, Add to cart, Request a Quote. Once the product is in the cart, the phone number gives its place to View cart: nothing moves. */
export function Buy({ slug, name }: { slug: string; name: string }) {
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const back = useRef(0);
  const cart = useSyncExternalStore(subscribeCart, getCart, serverCart), has = slug in cart;
  useEffect(() => () => clearTimeout(back.current), []);
  const add = () => {
    const full = (getCart()[slug] ?? 0) + qty > MAX_QTY;
    addToCart(slug, qty);
    setDone(true);
    clearTimeout(back.current);
    back.current = window.setTimeout(() => setDone(false), 1800);
    announce(full ? `${name}: the cart holds at most ${MAX_QTY}.` : `${name} added to your cart.`);
  };
  return (
    <>
      <div className="pub-buy__row"><Qty value={qty} onChange={setQty} name={name} /><button type="button" className="btn btn--primary" onClick={add}><span className="either"><span data-on={!done}>Add to cart</span><span data-on={done}>Added<Check /></span></span></button></div>
      <div className="pub-buy__row"><a className="btn" href="#quote">Request a Quote</a><span className="either either--btn"><a className="btn" data-on={!has} href={SITE.tel}>{SITE.phone}</a><a className="btn btn--cart" data-on={has} href="/cart/">View cart<b><span className="sr-only">, items: </span>{countCart(cart)}</b></a></span></div>
    </>
  );
}
