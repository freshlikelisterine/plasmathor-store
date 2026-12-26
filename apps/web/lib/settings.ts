import { codCountry } from "./places";

// What the shop sets in the admin (/admin/settings). Whole lei everywhere. The checkout shows these and the server charges
// them, both through the functions below.
export type Delivery = { price: number; freeFrom: number | null }; // freeFrom = no delivery cost from this much in products
export type StoreSettings = {
  delivery: Record<string, Delivery>; // by country code
  codMax: number | null; // the largest order that can be paid in cash at the door; null = any
  low: number; // from this many pieces down a product is running out (only the admin shows it)
};

// Until something is saved in the admin.
export const DEFAULTS: StoreSettings = { delivery: { RO: { price: 25, freeFrom: null } }, codMax: null, low: 3 };

// `products` = what the products cost, after any discount code. null = this country's price is confirmed by e-mail after the
// order, and nothing is paid online until then.
export function deliveryPrice({ delivery }: StoreSettings, country: string, products: number): number | null {
  if (!Object.hasOwn(delivery, country)) return null;
  const { price, freeFrom } = delivery[country];
  return freeFrom !== null && products >= freeFrom ? 0 : price;
}

export const codAllowed = ({ codMax }: StoreSettings, country: string, total: number) => codCountry(country) && (codMax === null || total <= codMax);
