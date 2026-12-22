import shipping from "@/content/shipping.json";

// The delivery price in lei for a country, or null when it has to be confirmed by e-mail first.
// The checkout shows it and the server charges it, both from here.
export function shippingPrice(country: string): number | null {
  const prices: Record<string, number> = shipping.prices;
  return Object.hasOwn(prices, country) ? prices[country] : null;
}
