import { Bracelet } from "./Bracelet";
import { Medallion } from "./Medallion";
import { Pyramid } from "./Pyramid";
import { Torus } from "./Torus";
import { Water } from "./Water";

export const drawings = ["torus", "pyramid", "bracelet", "seed", "flower", "tree", "seed-painting", "tree-painting", "jug", "cup", "cell"] as const;
export type DrawingKind = (typeof drawings)[number];

// The line drawing of a piece. `still`: without its moving light, for the large faint copy behind text.
export function Drawing({ kind, className, still }: { kind: DrawingKind; className?: string; still?: boolean }) {
  switch (kind) {
    case "torus":
      return <Torus className={className} />;
    case "pyramid":
      return <Pyramid className={className} still={still} />;
    case "bracelet":
      return <Bracelet className={className} still={still} />;
    case "seed":
    case "flower":
    case "tree":
      return <Medallion symbol={kind} className={className} still={still} />;
    case "seed-painting":
    case "tree-painting":
      return <Medallion symbol={kind === "seed-painting" ? "seed" : "tree"} className={className} still={still} loop={false} />;
    default:
      return <Water shape={kind} className={className} still={still} />;
  }
}

// How far a drawing's outline sits in from its own left or right edge, as a share of its width, at height `y` (-0.5 at
// the top, 0.5 at the bottom). The torus and the round pendants are circles of radius 0.45, the bracelet an ellipse of
// 0.485 by 0.46; the pyramid's sides run from its tip at the top to 0.05 from each edge at the bottom; the hydrogen
// devices have near enough straight sides.
export function drawingInset(kind: DrawingKind, y: number, side: "left" | "right"): number {
  switch (kind) {
    case "pyramid":
      return 0.5 - 0.45 * (y + 0.5);
    case "bracelet":
      return 0.5 - 0.485 * Math.sqrt(Math.max(0, 1 - (y / 0.46) ** 2));
    case "jug":
      return side === "left" ? 0.2 : 0.125;
    case "cup":
      return 0.35;
    case "cell":
      return y > 0.17 ? 0.38 : 0.21; // the plates under the two columns are narrower
    default:
      return 0.5 - Math.sqrt(Math.max(0, 0.45 ** 2 - y ** 2));
  }
}
