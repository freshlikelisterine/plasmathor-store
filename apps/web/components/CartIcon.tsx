import s from "./CartIcon.module.css";

// The cart glyph with a violet count; the count pops each time it changes.
export function CartIcon({ count }: { count: number }) {
  return (
    <span className={s.icon}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 3.5h2.6l2.2 11.2h11.1l2.1-7.8H6" />
          <circle cx="9.2" cy="19.2" r="1.4" />
          <circle cx="16.8" cy="19.2" r="1.4" />
        </g>
      </svg>
      {count > 0 && (
        <span key={count} className={s.badge} aria-hidden="true">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </span>
  );
}
