import type { HomeContent } from "@/lib/content";
import { Arrow, Card, Chat, Globe, Return } from "./Icons";
import s from "./ServiceStrip.module.css";

const icons: Record<string, typeof Globe> = { globe: Globe, return: Return, card: Card, chat: Chat };

// Before you order: delivery, returns, payment and help, on the tint (home page and category pages).
export function ServiceStrip({ service, id = "service-title" }: { service: HomeContent["service"]; id?: string }) {
  return (
    <section className={s.band} data-glow aria-labelledby={id}>
      <h2 id={id} className={s.title}>
        {service.title}
      </h2>
      <ul className={s.list}>
        {service.items.map((item) => {
          const Icon = icons[item.icon] ?? Globe;
          return (
            <li key={item.title} className={s.item}>
              <Icon className={s.icon} />
              <h3 className={s.itemTitle}>{item.title}</h3>
              <p className={s.text}>{item.text}</p>
              {item.link && (
                <a href={item.link.href} className={s.link} target="_blank" rel="noopener noreferrer">
                  {item.link.label}
                  <Arrow />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
