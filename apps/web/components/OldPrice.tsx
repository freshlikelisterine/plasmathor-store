import type { Locale } from "@/lib/i18n";
import s from "./OldPrice.module.css";

const label: Record<Locale, string> = { ro: "Preț vechi:", en: "Old price:", it: "Prezzo precedente:" };

// The price before a reduction, crossed out, after the price asked now. Screen readers hear what it is.
export function OldPrice({ price, locale }: { price?: string; locale: Locale }) {
  if (!price) return null;
  return (
    <>
      {" "}
      <s className={s.old}>
        <span className={s.label}>{label[locale]} </span>
        {price}
      </s>
    </>
  );
}
