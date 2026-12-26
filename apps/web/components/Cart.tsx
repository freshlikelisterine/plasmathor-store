"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CartContent } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { formatLei } from "@/lib/format";
import { MAX_QTY, addToCart, lineKey, removeFromCart, setQty, useCartLines } from "@/lib/cart";
import { missingPick } from "@/lib/picks";
import { pickText } from "@/lib/picks-text";
import { CartIcon } from "./CartIcon";
import { Formula } from "./Formula";
import { Arrow } from "./Icons";
import s from "./Cart.module.css";

type Ctx = { cart: CartContent; locale: Locale; show: () => void; added: (handle: string, detail?: string) => void };
const CartContext = createContext<Ctx | null>(null);

// Lines whose product is still in the catalogue, with name, price and photo filled in, and the picked options written out
// (`detail`). A line without the options its product needs cannot be ordered, so it is left out.
// Never more pieces than are left: `max` is what this line may hold.
function useLines(cart: CartContent) {
  const left: Record<string, number> = {};
  return useCartLines().flatMap((l) => {
    const p = cart.products[l.handle];
    if (!p) return [];
    const groups = p.options ? cart.options[p.options] : [];
    const picks = l.picks ?? {};
    if (missingPick(groups, picks)) return [];
    const max = Math.min(left[l.handle] ?? p.stock ?? MAX_QTY, MAX_QTY);
    if (max < 1) return [];
    const qty = Math.min(l.qty, max);
    if (p.stock !== undefined) left[l.handle] = max - qty;
    return [{ ...l, ...p, qty, max, key: lineKey(l), detail: pickText(groups, picks) }];
  });
}

// For pages that show the cart themselves (checkout): the catalogue, the lines and a way to open the drawer.
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart needs CartProvider");
  const lines = useLines(ctx.cart);
  return { ...ctx, lines, subtotal: lines.reduce((sum, l) => sum + l.qty * l.price, 0) };
}

// Holds the cart drawer for every page. The nav's cart button opens it; adding a product only shows a short
// notice under the cart icon, with a link to open the drawer if the shopper wants to.
export function CartProvider({ cart, locale, children }: { cart: CartContent; locale: Locale; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<{ handle: string; detail?: string; id: number } | null>(null);
  const show = useCallback(() => {
    setNotice(null);
    setOpen(true);
  }, []);
  const added = useCallback(
    (handle: string, detail?: string) => setNotice({ handle, detail, id: Date.now() }),
    []
  );
  const hideNotice = useCallback(() => setNotice(null), []);
  const closeDrawer = useCallback(() => setOpen(false), []);
  return (
    <CartContext.Provider value={{ cart, locale, show, added }}>
      {children}
      <div className={s.noticeRegion} aria-live="polite">
        {notice && cart.products[notice.handle] && (
          <AddedNotice
            key={notice.id}
            cart={cart}
            handle={notice.handle}
            detail={notice.detail}
            onView={show}
            onClose={hideNotice}
          />
        )}
      </div>
      <CartDrawer cart={cart} locale={locale} open={open} onClose={closeDrawer} />
    </CartContext.Provider>
  );
}

// "Added to cart": photo, name and "View cart", under the cart icon. Leaves by itself after a few seconds
// (it waits while the pointer or focus is on it); a new add replaces it.
function AddedNotice({
  cart,
  handle,
  detail,
  onView,
  onClose,
}: {
  cart: CartContent;
  handle: string;
  detail?: string; // the picked options
  onView: () => void;
  onClose: () => void;
}) {
  const [held, setHeld] = useState(false);
  const p = cart.products[handle];

  useEffect(() => {
    if (held) return;
    const t = window.setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [held, onClose]);

  return (
    <div
      className={s.notice}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <Image src={p.image} alt="" width={p.size} height={p.size} sizes="56px" className={s.noticeImg} />
      <div className={s.noticeText}>
        <span className={s.noticeLabel}>
          <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false">
            <path d="m4.8 10.4 3.3 3.3 7.1-7.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {cart.text.added}
        </span>
        <span className={s.noticeName}>{p.name}</span>
        {detail && (
          <span className={s.unit}>
            <Formula text={detail} />
          </span>
        )}
        <button type="button" className={s.noticeView} onClick={onView}>
          {cart.text.view}
          <Arrow />
        </button>
      </div>
      <button type="button" className={s.noticeClose} aria-label={cart.text.dismiss} onClick={onClose}>
        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false">
          <path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

// The nav's cart button with the number of pieces in the cart.
export function CartButton({ className, onClick }: { className?: string; onClick?: () => void }) {
  const ctx = useContext(CartContext);
  if (!ctx) return null;
  return <CartCount ctx={ctx} className={className} onClick={onClick} />;
}

function CartCount({ ctx, className, onClick }: { ctx: Ctx; className?: string; onClick?: () => void }) {
  const count = useLines(ctx.cart).reduce((n, l) => n + l.qty, 0);
  return (
    <button
      type="button"
      className={className}
      aria-label={`${ctx.cart.text.open} (${count})`}
      aria-haspopup="dialog"
      onClick={() => {
        onClick?.();
        ctx.show();
      }}
    >
      <CartIcon count={count} />
    </button>
  );
}

// The round "+" on a product card's photo: adds one piece and shows the "added" notice. Products with
// options to pick have none: they are added from their page.
export function AddToCart({ handle, name, className }: { handle: string; name: string; className?: string }) {
  const ctx = useContext(CartContext);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1400);
    return () => clearTimeout(t);
  }, [done]);
  if (!ctx || !ctx.cart.products[handle] || ctx.cart.products[handle].options) return null;
  const label = done ? ctx.cart.text.added : ctx.cart.text.add;
  return (
    <button
      type="button"
      className={`${s.add} ${className ?? ""}`}
      data-done={done}
      aria-label={`${label}: ${name}`}
      title={label}
      onClick={() => {
        addToCart(handle);
        setDone(true);
        ctx.added(handle);
      }}
    >
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path className={s.plus} d="M10 4.5v11M4.5 10h11" />
          <path className={s.check} d="m4.8 10.4 3.3 3.3 7.1-7.4" />
        </g>
      </svg>
    </button>
  );
}

function CartDrawer({
  cart,
  locale,
  open,
  onClose,
}: {
  cart: CartContent;
  locale: Locale;
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const lines = useLines(cart);
  const t = cart.text;
  const pieces = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const countText = (t.count[new Intl.PluralRules(locale).select(pieces)] ?? t.count.other).replace("{n}", String(pieces));

  // Open as a modal (focus moves in, the page behind is inert, Escape closes); the page stops scrolling meanwhile.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    root.style.paddingRight = gap ? `${gap}px` : "";
    return () => {
      root.style.overflow = "";
      root.style.paddingRight = "";
    };
  }, [open]);

  // A link inside the drawer goes to another page: the drawer closes behind it.
  useEffect(() => {
    onClose();
  }, [pathname]);

  return (
    <dialog
      ref={ref}
      className={s.drawer}
      aria-labelledby="cart-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // the dimmed page around the panel
      }}
    >
      <div className={s.panel}>
        <div className={s.head}>
          <h2 id="cart-title" className={s.title}>
            {t.title}
          </h2>
          {pieces > 0 && <span className={s.count}>{countText}</span>}
          <button type="button" className={s.close} aria-label={t.close} onClick={onClose}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {lines.length === 0 ? (
          <div className={s.empty}>
            <span className={s.emptyIcon}>
              <CartIcon count={0} />
            </span>
            <p className={s.emptyText}>{t.empty}</p>
            <Link href={cart.shopHref} className={s.button} onClick={onClose}>
              {t.emptyCta}
              <Arrow />
            </Link>
          </div>
        ) : (
          <>
            <ul className={s.lines}>
              {lines.map((l, i) => (
                <li key={l.key} className={s.line} style={{ "--i": i } as React.CSSProperties}>
                  <Link href={`/${locale}/products/${l.handle}`} className={s.thumb} onClick={onClose} tabIndex={-1}>
                    <Image src={l.image} alt="" width={l.size} height={l.size} sizes="88px" />
                  </Link>
                  <div className={s.info}>
                    <Link href={`/${locale}/products/${l.handle}`} className={s.name} onClick={onClose}>
                      {l.name}
                    </Link>
                    {l.detail && (
                      <span className={s.unit}>
                        <Formula text={l.detail} />
                      </span>
                    )}
                    <span className={s.unit}>{formatLei(l.price, locale)}</span>
                    <div className={s.controls}>
                      <div className={s.stepper} role="group" aria-label={`${t.quantity}: ${l.name}`}>
                        <button
                          type="button"
                          aria-label={t.decrease}
                          onClick={() => setQty(l.key, l.qty - 1)}
                          disabled={l.qty <= 1}
                        >
                          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
                            <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                        </button>
                        <output aria-live="polite">{l.qty}</output>
                        <button
                          type="button"
                          aria-label={t.increase}
                          onClick={() => setQty(l.key, l.qty + 1)}
                          disabled={l.qty >= l.max}
                        >
                          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
                            <path d="M2.5 6h7M6 2.5v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                        </button>
                      </div>
                      <button type="button" className={s.remove} onClick={() => removeFromCart(l.key)}>
                        {t.remove}
                      </button>
                    </div>
                  </div>
                  <span className={s.total}>{formatLei(l.qty * l.price, locale)}</span>
                </li>
              ))}
            </ul>

            <div className={s.foot}>
              <p className={s.sum}>
                <span>{t.subtotal}</span>
                <span className={s.sumValue}>{formatLei(subtotal, locale)}</span>
              </p>
              <p className={s.note}>{t.shipping}</p>
              <Link href={cart.checkoutHref} className={`${s.button} ${s.checkout}`} onClick={onClose}>
                {t.checkout}
                <Arrow />
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
