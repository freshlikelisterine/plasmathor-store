import Link from "next/link";
import type { ReactNode } from "react";
import type { LegalBlock } from "@/lib/content";
import s from "./LegalPage.module.css";

// Inline links in legal text are written [label](href). Store pages go through next/link (base path, prefetch);
// web, mail and phone links stay plain anchors.
export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const [, label, href] = m;
    parts.push(
      href.startsWith("/") ? (
        <Link key={m.index} href={href}>
          {label}
        </Link>
      ) : (
        <a key={m.index} href={href} {...(href.startsWith("http") ? { rel: "noopener" } : {})}>
          {label}
        </a>
      )
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export function Blocks({ blocks }: { blocks: LegalBlock[] }) {
  return blocks.map((b, i) => {
    if (typeof b === "string")
      return (
        <p key={i}>
          <Rich text={b} />
        </p>
      );
    if ("list" in b)
      return (
        <ul key={i}>
          {b.list.map((item, j) => (
            <li key={j}>
              <Rich text={item} />
            </li>
          ))}
        </ul>
      );
    return (
      <div key={i} className={s.tableWrap}>
        <table>
          <thead>
            <tr>
              {b.table.head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.table.rows.map((row, j) => (
              <tr key={j}>
                {row.map((cell, k) => (
                  <td key={k}>
                    <Rich text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  });
}
