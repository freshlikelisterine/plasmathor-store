import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { formatLei } from "@/lib/format";
import s from "./ProductCard.module.css";

// One product: square photo on white, name, price ("de la ..." when options cost more), and a note when sold out.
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
    <Link href={`/${locale}/products/${p.handle}`} className={s.card}>
      <Image src={p.image} alt={p.name} width={p.size} height={p.size} sizes={sizes} className={s.img} />
      <span className={s.name}>{p.name}</span>
      <span className={s.price}>
        {p.from ? from.replace("{price}", price) : price}
        {p.soldOut && <span className={s.soldOut}> · {soldOut}</span>}
      </span>
    </Link>
  );
}
