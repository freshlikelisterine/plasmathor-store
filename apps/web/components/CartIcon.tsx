export function CartIcon({ count }: { count: number }) {
  return (
    <span style={{ position: "relative", display: "inline-grid" }}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 3.5h2.6l2.2 11.2h11.1l2.1-7.8H6" />
          <circle cx="9.2" cy="19.2" r="1.4" />
          <circle cx="16.8" cy="19.2" r="1.4" />
        </g>
      </svg>
      {count > 0 && (
        <span
          style={{
            position: "absolute",
            top: -6,
            right: -8,
            minWidth: 17,
            height: 17,
            padding: "0 4px",
            borderRadius: 9,
            background: "var(--accent)",
            color: "#fff",
            fontSize: 11,
            lineHeight: "17px",
            textAlign: "center",
          }}
        >
          {count > 9 ? "9+" : count}
        </span>
      )}
    </span>
  );
}
