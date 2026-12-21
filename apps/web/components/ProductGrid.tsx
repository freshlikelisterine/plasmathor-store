"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { ProductCard } from "./ProductCard";
import s from "./ProductGrid.module.css";

type Sort = "featured" | "priceAsc" | "priceDesc";

// A category's products: the count and a sort menu above, then the grid (2 / 3 / 4 across).
export function ProductGrid({
  products,
  locale,
  count,
  sort,
  from,
  soldOut,
}: {
  products: Product[];
  locale: Locale;
  count: string; // "25 de produse", already worded for the number
  sort: { label: string; featured: string; priceAsc: string; priceDesc: string };
  from: string;
  soldOut: string;
}) {
  const [order, setOrder] = useState<Sort>("featured");
  const shown = useMemo(() => {
    if (order === "featured") return products;
    const dir = order === "priceAsc" ? 1 : -1;
    return [...products].sort((a, b) => (a.price - b.price) * dir); // stable: equal prices keep their order
  }, [products, order]);

  return (
    <>
      <div className={s.bar}>
        <p className={s.count}>{count}</p>
        <label className={s.sort}>
          <span>{sort.label}</span>
          <select value={order} onChange={(e) => setOrder(e.target.value as Sort)} className={s.select}>
            <option value="featured">{sort.featured}</option>
            <option value="priceAsc">{sort.priceAsc}</option>
            <option value="priceDesc">{sort.priceDesc}</option>
          </select>
        </label>
      </div>
      <ul className={s.grid}>
        {shown.map((p) => (
          <li key={p.handle}>
            <ProductCard
              product={p}
              locale={locale}
              from={from}
              soldOut={soldOut}
              sizes="(max-width: 699px) 50vw, (max-width: 1099px) 33vw, 18rem"
            />
          </li>
        ))}
      </ul>
    </>
  );
}
