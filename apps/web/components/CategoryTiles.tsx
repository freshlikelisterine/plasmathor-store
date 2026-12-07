import Image from "next/image";
import Link from "next/link";
import type { HomeContent } from "@/lib/content";
import { SwipeRow } from "./SwipeRow";
import s from "./CategoryTiles.module.css";

type Tile = HomeContent["hero"]["categories"][number];

// The category tiles (photo + name). On the home page under the hero, untitled; on a category page with a title.
export function CategoryTiles({
  tiles,
  label,
  title,
  white,
}: {
  tiles: Tile[];
  label: string;
  title?: string;
  white?: boolean;
}) {
  return (
    <section
      className={white ? `${s.band} ${s.white}` : s.band}
      data-glow
      aria-label={title ? undefined : label}
      aria-labelledby={title ? "tiles-title" : undefined}
    >
      {title && (
        <h2 id="tiles-title" className={s.title}>
          {title}
        </h2>
      )}
      <SwipeRow className={s.range}>
        {tiles.map((cat) => (
          <li key={cat.href}>
            <Link href={cat.href} className={s.tile}>
              <Image src={cat.image} alt="" width={600} height={600} sizes="11rem" className={s.tileImg} />
              <span className={s.tileLabel}>{cat.label}</span>
            </Link>
          </li>
        ))}
      </SwipeRow>
    </section>
  );
}
