import file from "@/content/collections.json";
import type { Locale } from "./i18n";

// The same page in another language. Every address is the same after the language, except the categories',
// which are translated (content/collections.json).
export function inLanguage(pathname: string, to: Locale): string {
  const [, from, section, slug, ...rest] = pathname.split("/");
  const category =
    section === "collections" ? file.collections.find((c) => c.slug[from as Locale] === slug)?.slug[to] : undefined;
  return ["", to, section, category ?? slug, ...rest].filter((part, i) => i === 0 || part !== undefined).join("/");
}
