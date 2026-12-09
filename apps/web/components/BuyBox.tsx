"use client";

import { useEffect, useState } from "react";
import type { ProductText } from "@/lib/content";
import { MAX_QTY, addToCart } from "@/lib/cart";
import { useCart } from "./Cart";
import s from "./BuyBox.module.css";

// Quantity and "Add to cart" on a product page. Adding shows the usual notice under the cart icon and opens nothing;
// the button reads "Added" for a moment and the quantity goes back to one.
export function BuyBox({ handle, t }: { handle: string; t: ProductText }) {
  const { cart, added } = useCart();
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(timer);
  }, [done]);
  if (!cart.products[handle]) return null;

  return (
    <div className={s.box}>
      <div className={s.stepper} role="group" aria-label={t.quantity}>
        <button type="button" aria-label={t.decrease} onClick={() => setQty(qty - 1)} disabled={qty <= 1}>
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
            <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <output aria-live="polite">{qty}</output>
        <button type="button" aria-label={t.increase} onClick={() => setQty(qty + 1)} disabled={qty >= MAX_QTY}>
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
            <path d="M2.5 6h7M6 2.5v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <button
        type="button"
        className={s.add}
        data-done={done}
        onClick={() => {
          addToCart(handle, qty);
          added(handle);
          setDone(true);
          setQty(1);
        }}
      >
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false" className={s.check}>
          <path d="m4.8 10.4 3.3 3.3 7.1-7.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span aria-live="polite">{done ? t.added : t.add}</span>
      </button>
    </div>
  );
}
