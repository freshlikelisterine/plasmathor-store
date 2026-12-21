// A line drawing of a Rodin-wound torus seen from the front: two rims and the crossing spiral windings between them,
// in the text colour. With `measure`, a dimension line across the full width and its label sit under it.

const R = 90; // outer rim
const r = 30; // inner rim
const WINDINGS = 24;
const TURN = (80 * Math.PI) / 180; // how far round one winding travels from the inner rim to the outer

function spiral(start: number, dir: 1 | -1): string {
  const points: string[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const a = start + dir * t * TURN;
    const rad = r + (R - r) * t;
    points.push(`${(rad * Math.cos(a)).toFixed(2)} ${(rad * Math.sin(a)).toFixed(2)}`);
  }
  return `M${points.join("L")}`;
}

const windings = Array.from({ length: WINDINGS }, (_, i) => (i * 2 * Math.PI) / WINDINGS).flatMap((a) => [
  spiral(a, 1),
  spiral(a, -1),
]);

export function Torus({ measure, className }: { measure?: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox={measure ? "-100 -100 200 236" : "-100 -100 200 200"}
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <g strokeWidth="0.6" opacity="0.55">
        {windings.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <circle r={R} strokeWidth="1.4" />
      <circle r={r} strokeWidth="1.4" />
      {measure && (
        <g strokeWidth="1">
          <path d={`M${-R} 104v12M${R} 104v12M${-R} 110H${R}`} />
          <text x="0" y="132" textAnchor="middle" fill="currentColor" stroke="none" fontSize="13">
            {measure}
          </text>
        </g>
      )}
    </svg>
  );
}
