"use client";

import { useSyncExternalStore } from "react";
import type { OptionGroup } from "./content";

// What the shopper has picked on product pages (size, plasma), per set of options: shared by the buy box and the bar at
// the bottom, and kept when they switch to another colour of the same piece. Forgotten when the page is reloaded.
export type Picks = Record<string, string>; // option group id -> chosen value id

const NONE: Picks = {};
let picks: Record<string, Picks> = {};
const listeners = new Set<() => void>();

export function setPick(set: string, group: string, value: string) {
  picks = { ...picks, [set]: { ...picks[set], [group]: value } };
  listeners.forEach((l) => l());
}

export function usePicks(set: string | undefined): Picks {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (set ? (picks[set] ?? NONE) : NONE),
    () => NONE
  );
}

// The first group still without a valid choice.
export function missingPick(groups: OptionGroup[], chosen: Picks): OptionGroup | undefined {
  return groups.find((g) => !g.values.some((v) => v.id === chosen[g.id]));
}

// "18 cm, Colagen"
export function pickText(groups: OptionGroup[], chosen: Picks): string {
  return groups.map((g) => g.values.find((v) => v.id === chosen[g.id])?.label ?? "").filter(Boolean).join(", ");
}
