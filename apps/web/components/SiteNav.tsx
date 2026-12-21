"use client";

import { useEffect, useState, type FocusEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { languages } from "@/lib/i18n";
import type { NavContent } from "@/lib/content";
import { Mark } from "./Mark";
import { CartButton } from "./Cart";
import { Arrow, Chat, Chevron } from "./Icons";
import s from "./SiteNav.module.css";

// Desktop (>= 1200px): a plain bar with every section visible. A soft pill slides to the section under the pointer;
// sections with subcategories carry a chevron and open a dropdown.
// Mobile: the mark is the menu button (large at the top, docks in the corner on scroll) and opens a full-screen menu,
// where a section's subcategories fold open under it, with a WhatsApp button pinned to the bottom.
export function SiteNav({ nav, locale }: { nav: NavContent; locale: string }) {
  const pathname = usePathname();
  const homeHref = `/${locale}`;
  const [open, setOpen] = useState(false);
  const [docked, setDocked] = useState(false);
  const [pill, setPill] = useState({ x: 0, w: 0, on: false, snap: true });
  const [expanded, setExpanded] = useState<string | null>(null);

  // The hover pill: jumps into place when it appears, then slides from section to section.
  const pillTo = (li: HTMLElement) => setPill((p) => ({ x: li.offsetLeft, w: li.offsetWidth, on: true, snap: !p.on }));
  const pillOff = () => setPill((p) => ({ ...p, on: false }));
  const onNavBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) pillOff();
  };

  // Same page in another language: swap the first path segment.
  const inLanguage = (code: string) => pathname.replace(new RegExp(`^/${locale}(?=/|$)`), `/${code}`);

  useEffect(() => {
    const onScroll = () => setDocked(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1200) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const close = () => setOpen(false);

  const languageLinks = (short: boolean) =>
    languages.map((lang) => (
      <li key={lang.code}>
        <Link
          href={inLanguage(lang.code)}
          hrefLang={lang.code}
          lang={lang.code}
          className={short ? s.barLanguage : s.language}
          aria-current={lang.code === locale ? "true" : undefined}
          onClick={close}
        >
          {short ? lang.code.toUpperCase() : lang.name}
        </Link>
      </li>
    ));

  return (
    <>
      <header className={s.bar}>
        <Link href={homeHref} className={s.brand} aria-label={nav.home} onClick={close}>
          <span className={s.brandMark}>
            <Mark stroke={13} />
          </span>
          PlasmaThor
        </Link>

        <nav className={s.desktopNav} aria-label={nav.main} onPointerLeave={pillOff} onBlur={onNavBlur}>
          <span
            className={s.pill}
            data-on={pill.on}
            data-snap={pill.snap}
            style={{ transform: `translateX(${pill.x}px)`, width: pill.w }}
            aria-hidden="true"
          />
          <ul className={s.barList}>
            {nav.items.map((item) => (
              <li
                key={item.href}
                className={s.barItem}
                onPointerEnter={(e) => pillTo(e.currentTarget)}
                onFocus={(e) => pillTo(e.currentTarget)}
              >
                <Link href={item.href} className={s.barLink}>
                  {item.label}
                  {item.children && <Chevron className={s.chevron} />}
                </Link>
                {item.children && (
                  <ul className={`${s.dropdown} ${item.children.length > 6 ? s.dropdownWide : ""}`}>
                    {item.children.map((child, j) => (
                      <li key={child.href} style={{ "--j": j } as React.CSSProperties}>
                        <Link href={child.href} className={s.dropdownLink}>
                          {child.label}
                          <Arrow className={s.dropArrow} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <ul className={s.barLanguages} aria-label={nav.language}>
          {languageLinks(true)}
        </ul>

        <CartButton className={s.cart} />
      </header>

      {/* Phones: outside the header, next to the mark. The header scrolls away, and a fixed button inside it can go astray in Safari. */}
      <CartButton className={`${s.cart} ${s.cartFloat}`} />

      <button
        type="button"
        className={`${s.toggle} ${docked || open ? s.docked : ""}`}
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? nav.close : nav.open}
        onClick={() => setOpen((v) => !v)}
      >
        <Mark open={open} stroke={10} />
      </button>

      <nav id="site-menu" className={`${s.menu} ${open ? s.menuOpen : ""}`} aria-hidden={!open} inert={!open}>
        <ul className={s.list}>
          {nav.items.map((item, i) => {
            const isOpen = expanded === item.href;
            const subId = `menu-sub-${i}`;
            return (
              <li key={item.href} className={s.item} style={{ "--i": i } as React.CSSProperties}>
                <div className={s.itemRow}>
                  <Link href={item.href} className={s.link} onClick={close}>
                    {item.label}
                  </Link>
                  {item.children && (
                    <button
                      type="button"
                      className={s.expand}
                      aria-expanded={isOpen}
                      aria-controls={subId}
                      aria-label={`${nav.sub}: ${item.label}`}
                      onClick={() => setExpanded(isOpen ? null : item.href)}
                    >
                      <Chevron className={s.expandIcon} />
                    </button>
                  )}
                </div>
                {item.children && (
                  <div id={subId} className={`${s.subWrap} ${isOpen ? s.subOpen : ""}`} inert={!isOpen}>
                    <div className={s.subClip}>
                      <ul className={s.sub}>
                        {item.children.map((child) => (
                          <li key={child.href}>
                            <Link href={child.href} className={s.subLink} onClick={close}>
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <ul className={s.languages} aria-label={nav.language}>
          {languageLinks(false)}
        </ul>

        {/* Pinned to the bottom of the screen while the menu is open. */}
        <a href={nav.whatsapp.href} className={s.whatsapp} target="_blank" rel="noopener noreferrer">
          <Chat />
          {nav.whatsapp.label}
        </a>
      </nav>
    </>
  );
}
