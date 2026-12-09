"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { addToCart } from "@/lib/cart";
import { useCart } from "./Cart";
import s from "./StickyBuy.module.css";

// A slim bar at the bottom of the screen with the photo, name, price and "Add to cart". It slides in once the
// page's own buy area (`watch`, an element id) has scrolled up out of view, and leaves when it comes back.
export function StickyBuy({
  watch,
  handle,
  name,
  price,
  image,
  add,
  addedLabel,
}: {
  watch: string;
  handle: string;
  name: string;
  price: string;
  image: string;
  add: string;
  addedLabel: string;
}) {
  const { cart, added } = useCart();
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = document.getElementById(watch);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(timer);
  }, [done]);

  if (!cart.products[handle]) return null;

  return (
    <div className={s.bar} data-shown={shown} inert={!shown}>
      <Image src={image} alt="" width={96} height={96} sizes="48px" className={s.photo} />
      <span className={s.name}>{name}</span>
      <span className={s.price}>{price}</span>
      <button
        type="button"
        className={s.add}
        onClick={() => {
          addToCart(handle, 1);
          added(handle);
          setDone(true);
        }}
      >
        <span aria-live="polite">{done ? addedLabel : add}</span>
      </button>
    </div>
  );
}
