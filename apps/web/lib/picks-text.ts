import type { OptionGroup } from "./content";

// "18 cm, Colagen"
export function pickText(groups: OptionGroup[], chosen: Record<string, string>): string {
  return groups.map((g) => g.values.find((v) => v.id === chosen[g.id])?.label ?? "").filter(Boolean).join(", ");
}
