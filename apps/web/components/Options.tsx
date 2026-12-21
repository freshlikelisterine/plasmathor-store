"use client";

import type { OptionGroup } from "@/lib/content";
import { setPick, type Picks } from "@/lib/picks";
import { Formula } from "./Formula";
import s from "./Options.module.css";

// The choices a product needs before it can go in the cart: a row of equal buttons (sizes) or two columns of names (plasma)
// per group. `missing` = the group the
// shopper still has to choose from, shown after they press "Add to cart" too early.
export function Options({
  set,
  groups,
  chosen,
  missing,
}: {
  set: string;
  groups: OptionGroup[];
  chosen: Picks;
  missing?: string;
}) {
  return (
    <div className={s.options}>
      {groups.map((g) => (
        <fieldset key={g.id} className={s.group} aria-describedby={missing === g.id ? `ask-${g.id}` : undefined}>
          <legend className={s.label}>{g.label}</legend>
          <div
            className={g.even ? s.row : s.pills}
            style={g.even ? ({ "--n": g.values.length } as React.CSSProperties) : undefined}
          >
            {g.values.map((v) => (
              <label key={v.id} className={s.pill}>
                <input
                  type="radio"
                  name={`${set}-${g.id}`}
                  data-group={g.id}
                  value={v.id}
                  aria-label={v.short ? v.label : undefined}
                  checked={chosen[g.id] === v.id}
                  onChange={() => setPick(set, g.id, v.id)}
                />
                <span>
                  {/* One box inside, so a formula and its subscripts stay on one line. */}
                  <span>
                    <Formula text={v.short ?? v.label} />
                  </span>
                </span>
              </label>
            ))}
          </div>
          {missing === g.id ? (
            <p id={`ask-${g.id}`} className={s.ask} role="alert">
              {g.ask}
            </p>
          ) : (
            g.hint && <p className={s.hint}>{g.hint}</p>
          )}
        </fieldset>
      ))}
    </div>
  );
}
