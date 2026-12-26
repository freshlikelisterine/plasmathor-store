// A product's price as the admin has set it. All amounts in whole lei here.

// `price`: sold for `value` lei instead of the normal price. `percent`: `value` % off it.
export type Sale = { kind: "price" | "percent"; value: number };

export function salePrice(normal: number, sale: Sale | null): number {
  if (!sale) return normal;
  return sale.kind === "price" ? sale.value : Math.max(1, Math.round((normal * (100 - sale.value)) / 100));
}

// A reduction must reduce: 1-90 %, or a price below the normal one.
export const validSale = (normal: number, { kind, value }: Sale) =>
  Number.isInteger(value) && value > 0 && (kind === "percent" ? value <= 90 : value < normal) && salePrice(normal, { kind, value }) < normal;

// A product's row in the database, laid over content/catalog.json by lib/content.ts.
export type ProductState = {
  price_bani: number | null; // the normal price; null = the file's
  sale_kind: Sale["kind"] | null;
  sale_value: number | null;
  sale_was_bani: number | null; // the old price to show crossed out
  hidden: boolean;
  sold_out: boolean;
  stock: number | null;
};
