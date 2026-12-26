// A discount code, as the checkout and the server both count it. All amounts in whole lei.
export type Code = {
  code: string;
  kind: "percent" | "amount";
  value: number;
  min: number; // the products must cost at least this much; 0 = no minimum
};

// The products' total from which the code works. A fixed sum never makes them free.
export const codeFrom = (c: Code) => (c.kind === "amount" ? Math.max(c.min, c.value + 1) : c.min);

// What it takes off the products (delivery is never reduced).
export function codeOff(subtotal: number, c: Code | null): number {
  if (!c || subtotal < codeFrom(c)) return 0;
  return c.kind === "amount" ? c.value : Math.min(subtotal - 1, Math.round((subtotal * c.value) / 100));
}

// As typed by a customer, or null when it cannot be a code.
export function cleanCode(typed: unknown): string | null {
  const code = typeof typed === "string" ? typed.replace(/\s/g, "").toUpperCase() : "";
  return /^[A-Z0-9_-]{3,20}$/.test(code) ? code : null;
}

// A code works while it is on, before its end and under its limit. An order waiting for its card payment counts as a use.
export const codeWorks = (c: { active: boolean; ended: boolean; max_uses: number | null; uses: number }) =>
  c.active && !c.ended && (c.max_uses === null || c.uses < c.max_uses);
