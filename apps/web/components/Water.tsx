import s from "./Water.module.css";

// Line drawings of the hydrogen devices, in the text colour, with bubbles of hydrogen rising through the water:
// "jug" and "cup" are the devices seen from the front; "cell" is what works inside an inhaler: water split into
// hydrogen (left, twice as much of it) and oxygen (right). `still` leaves the bubbles out: for the large faint copy.

export type WaterShape = "jug" | "cup" | "cell";

type Bubble = { x: number; from: number; to: number; r: number; dur: number; begin: number; colour: string };
const COLOURS = ["#25b8c8", "#7a4be0", "#25b8c8", "#e24bb4"];

// `count` bubbles from a stretch of `width` around `x`, spread evenly over time so the stream never stops or bunches up.
function stream(x: number, width: number, from: number, to: number, count: number, size = 1): Bubble[] {
  return Array.from({ length: count }, (_, i) => {
    const dur = 4.2 + ((i * 7) % 5) * 0.55;
    return {
      x: x + (((i * 0.618) % 1) - 0.5) * width,
      from,
      to,
      r: (1.1 + ((i * 5) % 4) * 0.55) * size,
      dur,
      begin: -((i * 0.2764 + x * 0.013 + 1) % 1) * dur,
      colour: COLOURS[(i * 3 + Math.floor(i / 4)) % COLOURS.length],
    };
  });
}

const bubbles: Record<WaterShape, Bubble[]> = {
  jug: [...stream(-29, 24, 40, -42, 16), ...stream(11, 24, 40, -42, 16)],
  cup: stream(0, 42, 42, -56, 22),
  cell: [...stream(-40, 24, 26, -18, 18), ...stream(40, 24, 26, -48, 9)],
};

function Jug() {
  return (
    <>
      <path d="M-61.5-46H34.2L33.6 44H-57.5Z" fill="currentColor" opacity="0.06" stroke="none" />
      <path d="M-61.5-46H34.2" strokeWidth="0.8" opacity="0.6" />
      {/* Body with its spout, lid and knob */}
      <path d="M-75-67L-62-54L-57.5 44H33.6L35-65" strokeWidth="1.4" />
      <path d="M-75-67Q-70-74-62-74H36Q41-74 41-69V-65H-73" strokeWidth="1.4" />
      <path d="M-15-74V-79Q-15-82-12-82H12Q15-82 15-79V-74" strokeWidth="1.2" />
      {/* The two plasma vials, held under the lid */}
      <path d="M-36-86H-26V12A5 5 0 0 1-36 12ZM22-86H12V12A5 5 0 0 0 22 12Z" strokeWidth="1.1" />
      <path d="M-36-56H-26M12-56H22" strokeWidth="0.8" />
      {/* Handle and base */}
      <path d="M41-70H60Q75-70 75-55V72Q75 80 67 80H-53Q-61 80-61 72V44H52Q58 44 58 38V-46Q58-53 51-53H35" strokeWidth="1.4" />
      {/* The two cells, the display and the button */}
      <ellipse cx="-29" cy="41" rx="15" ry="2.6" strokeWidth="1" />
      <ellipse cx="11" cy="41" rx="15" ry="2.6" strokeWidth="1" />
      <rect x="-30" y="51" width="42" height="21" rx="2.5" strokeWidth="1" />
      <circle cx="60" cy="61" r="4.5" strokeWidth="1" />
    </>
  );
}

function Cup() {
  return (
    <>
      <path d="M-27.5-60H27.5V44H-27.5Z" fill="currentColor" opacity="0.06" stroke="none" />
      <path d="M-27.5-60H27.5" strokeWidth="0.8" opacity="0.6" />
      <path d="M-30-76V-88Q-30-93-25-93H25Q30-93 30-88V-76Z" strokeWidth="1.4" />
      <path d="M-26-76V-71M26-76V-71" strokeWidth="1.1" />
      <path d="M-30 46V-67Q-30-71-26-71H26Q30-71 30-67V46" strokeWidth="1.4" />
      <path d="M-27 43V-64M27 43V-64" strokeWidth="0.6" opacity="0.5" />
      <path d="M-30 46H30V88Q30 93 25 93H-25Q-30 93-30 88Z" strokeWidth="1.4" />
      <path d="M-30 54H30" strokeWidth="1.6" stroke="#25b8c8" />
      <ellipse cy="43" rx="20" ry="2.4" strokeWidth="0.9" />
      <circle cy="73" r="6" strokeWidth="1.1" />
    </>
  );
}

function Cell() {
  return (
    <>
      <path d="M-56.5-20H-23.5V28Q-23.5 32-27.5 32H-52.5Q-56.5 32-56.5 28Z" fill="currentColor" opacity="0.06" stroke="none" />
      <path d="M23.5-50H56.5V28Q56.5 32 52.5 32H27.5Q23.5 32 23.5 28Z" fill="currentColor" opacity="0.06" stroke="none" />
      <path d="M-56.5-20H-23.5M23.5-50H56.5" strokeWidth="0.8" opacity="0.6" />
      {/* The two columns with their outlets */}
      {[-40, 40].map((x) => (
        <g key={x}>
          <path
            d={`M${x - 3}-94V-82H${x - 11}Q${x - 18}-82 ${x - 18}-75V28Q${x - 18} 34 ${x - 12} 34H${x + 12}Q${x + 18} 34 ${x + 18} 28V-75Q${x + 18}-82 ${x + 11}-82H${x + 3}V-94`}
            strokeWidth="1.4"
          />
          <path d={`M${x + 18}-68H${x + 12}M${x + 18}-50H${x + 14}M${x + 18}-32H${x + 12}M${x + 18}-14H${x + 14}M${x + 18} 4H${x + 12}M${x + 18} 22H${x + 14}`} strokeWidth="0.7" opacity="0.6" />
        </g>
      ))}
      {/* The pipes down to the stack of plates, the membrane in its middle */}
      <path d="M-43 34V58Q-43 66-35 66H-24M-37 34V57Q-37 60-34 60H-24M43 34V58Q43 66 35 66H24M37 34V57Q37 60 34 60H24" strokeWidth="1.1" />
      <rect x="-24" y="44" width="48" height="46" rx="3" strokeWidth="1.4" />
      <path d="M-16 44V90M-9 44V90M9 44V90M16 44V90" strokeWidth="0.9" opacity="0.7" />
      <path d="M0 44V90" strokeWidth="2" strokeDasharray="2.5 2.5" stroke="#25b8c8" />
      <g fill="currentColor" stroke="none" fontSize="13" textAnchor="middle">
        <text x="-41" y="-42">
          H
          <tspan fontSize="8.5" dy="3">
            2
          </tspan>
        </text>
        <text x="39" y="-61">
          O
          <tspan fontSize="8.5" dy="3">
            2
          </tspan>
        </text>
      </g>
    </>
  );
}

const shapes = { jug: Jug, cup: Cup, cell: Cell };

export function Water({ shape, className, still = false }: { shape: WaterShape; className?: string; still?: boolean }) {
  const Shape = shapes[shape];
  return (
    <svg className={className} viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <Shape />
      {!still && (
        <g className={s.bubbles} strokeWidth="0.9">
          {bubbles[shape].map((b, i) => {
            const time = { dur: `${b.dur.toFixed(2)}s`, begin: `${b.begin.toFixed(2)}s`, repeatCount: "indefinite" };
            return (
              <circle key={i} cx={b.x.toFixed(2)} cy={b.from} r={b.r.toFixed(2)} stroke={b.colour} fill={b.colour} fillOpacity="0.18" opacity="0">
                <animate attributeName="cy" from={b.from} to={b.to} {...time} />
                <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.15;0.8;1" {...time} />
              </circle>
            );
          })}
        </g>
      )}
    </svg>
  );
}
