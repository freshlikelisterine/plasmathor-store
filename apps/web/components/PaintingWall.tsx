import Image from "next/image";
import Link from "next/link";
import type { HomeContent, WallPainting } from "@/lib/content";
import { Arrow } from "./Icons";
import { SwipeRow } from "./SwipeRow";
import s from "./PaintingWall.module.css";

// The round paintings hung on a pale wall, big and small as in a real room. Each links to its page. Phones: a swipe row.
export function PaintingWall({ t, paintings }: { t: HomeContent["wall"]; paintings: WallPainting[] }) {
  return (
    <section className={s.wall} aria-labelledby="wall-title">
      <div className={s.head}>
        <div>
          <h2 id="wall-title" className={s.title}>
            {t.title}
          </h2>
          <p className={s.text}>{t.text}</p>
        </div>
        <Link href={t.href} className={s.all}>
          {t.cta}
          <Arrow />
        </Link>
      </div>
      <SwipeRow className={s.list}>
        {paintings.map((p) => (
          <li key={p.handle}>
            <Link href={p.href} className={s.painting}>
              <Image src={p.image} alt="" width={700} height={700} sizes="(max-width: 899px) 62vw, 24rem" className={s.photo} />
              <span className={s.name}>{p.name}</span>
            </Link>
          </li>
        ))}
      </SwipeRow>
    </section>
  );
}
