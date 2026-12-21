import { Fragment } from "react";
import s from "./Formula.module.css";

// Text that may hold chemical formulas written with subscript digits (CO₂, TiO₂). Those glyphs come out tiny or from
// another font, so each one is set as a real subscript at a readable size.
const SUB = "₀₁₂₃₄₅₆₇₈₉";

export function Formula({ text }: { text: string }) {
  const parts = text.split(/([₀-₉]+)/);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 ? (
      <sub key={i} className={s.sub}>
        {[...part].map((c) => SUB.indexOf(c)).join("")}
      </sub>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
