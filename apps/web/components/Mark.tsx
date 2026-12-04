import s from "./Mark.module.css";

// PlasmaThor mark: seven rings (seed of life), colours and geometry from the brand
// logo animation study. Animation = "draw-on", played once on load.
const R = 55;
const RINGS = [
  { cx: 120, cy: 120, color: "#5B3A8E" },
  { cx: 120, cy: 65, color: "#F37B3B" },
  { cx: 167.63, cy: 92.5, color: "#FBB91F" },
  { cx: 167.63, cy: 147.5, color: "#9DBF4B" },
  { cx: 120, cy: 175, color: "#2EA3DB" },
  { cx: 72.37, cy: 147.5, color: "#263B8E" },
  { cx: 72.37, cy: 92.5, color: "#D0312D" },
];

// stroke is in viewBox units (256 wide). Pick it per display size so the line stays
// around 1.5-2 real pixels: thinner lines break up on low-resolution screens.
export function Mark({ open = false, stroke = 5.5, className }: { open?: boolean; stroke?: number; className?: string }) {
  return (
    <svg viewBox="-8 -8 256 256" className={`${s.mark} ${open ? s.open : ""} ${className ?? ""}`} aria-hidden="true" focusable="false">
      <g className={s.spin}>
        {RINGS.map((r, i) => (
          <g
            key={i}
            className={s.petal}
            style={{ "--dx": `${r.cx - 120}px`, "--dy": `${r.cy - 120}px` } as React.CSSProperties}
          >
            <circle
              className={s.ring}
              style={{ animationDelay: `${0.15 + i * 0.12}s` }}
              cx={r.cx}
              cy={r.cy}
              r={R}
              fill="none"
              stroke={r.color}
              strokeWidth={stroke}
              pathLength={1}
              transform={`rotate(-90 ${r.cx} ${r.cy})`}
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
