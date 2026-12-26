import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { formatLei } from "@/lib/format";
import { AddToCart } from "./Cart";
import { OldPrice } from "./OldPrice";
import s from "./ProductCard.module.css";

// One product: square photo on white, name, price ("de la ..." when options cost more), and a note when sold out.
// A round "+" on the photo's corner adds it to the cart (not for products with options or sold out).
export function ProductCard({
  product: p,
  locale,
  sizes,
  from,
  soldOut,
}: {
  product: Product;
  locale: Locale;
  sizes: string;
  from: string; // "de la {price}"
  soldOut: string;
}) {
  const price = formatLei(p.price, locale);
  return (
    <div className={s.card}>
      <Link href={`/${locale}/products/${p.handle}`} className={s.link}>
        <Image src={p.image} alt={p.name} width={p.size} height={p.size} sizes={sizes} className={s.img} />
        <span className={s.name}>{p.name}</span>
        <span className={s.price}>
          {p.from ? from.replace("{price}", price) : price}
          <OldPrice price={p.oldPrice ? formatLei(p.oldPrice, locale) : undefined} locale={locale} />
          {p.soldOut && <span className={s.soldOut}> · {soldOut}</span>}
        </span>
      </Link>
      {!p.from && !p.soldOut && (
        <span className={s.addSlot}>
          <AddToCart handle={p.handle} name={p.name} className={s.add} />
        </span>
      )}
    </div>
  );
}
