import type { Locale } from "./i18n";

const tag: Record<Locale, string> = { ro: "ro-RO", en: "en-GB", it: "it-IT" };

// Prices are whole lei for now ("9.000 lei" / "9,000 lei"). EUR for Italy is an open decision.
export function formatLei(amount: number, locale: Locale): string {
  const n = new Intl.NumberFormat(tag[locale], { maximumFractionDigits: 0, useGrouping: "always" }).format(amount);
  return `${n} lei`;
}
