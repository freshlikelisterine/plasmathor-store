import type { Locale } from "./i18n";

// The only place pages get their text from. Today it reads JSON files in /content;
// later it can read from the CMS without the pages changing.

export type Photo = { src: string; alt: string; width: number; height: number };

export type HomeContent = {
  meta: { title: string; description: string };
  hero: {
    title: string;
    titleRest: string; // second half of the headline, set in a softer tone
    cta: string;
    href: string;
    photo: Photo;
    rangeLabel: string;
    categories: { label: string; href: string; image: string }[];
  };
  // Light band before the dark T6 band: three close-ups of what the coil is made of.
  // Delivery, returns, payment and help, from the current store's own pages (2026-12-03).
  service: {
    title: string;
    items: { icon: string; title: string; text: string; link?: { label: string; href: string } }[];
  };
  // The T6's app (facts from the T6 product page): program kinds and the LED colours it offers.
  app: {
    title: string;
    text: string;
    groupsLabel: string;
    groups: string[];
    lightLabel: string;
    lights: { key: string; label: string }[];
    image: { src: string; alt: string; width: number; height: number };
  };
  // Showroom in Bucharest, visits by appointment (store fact); photo is a placeholder until the room is photographed.
  showroom: {
    title: string;
    text: string;
    call: string;
    callHref: string;
    write: string;
    writeHref: string;
    image: { src: string; alt: string; width: number; height: number };
  };
  made: { title: string; items: { title: string; text: string; image: string; alt: string }[] };
  // The hero product on a dark band. Price is in lei, formatted per language.
  feature: {
    title: string;
    text: string;
    facts: { label: string; value: string }[];
    price: number;
    cta: string;
    href: string;
    photo: Photo; // shown until the 3D coil has loaded, and instead of it without WebGL
    model: string; // accessible name of the 3D coil
  };
  // One row of real products per line; `products` are handles in content/catalog.json.
  rows: { title: string; viewAll: string; href: string; products: string[] }[];
};

const home: Record<Locale, () => Promise<{ default: HomeContent }>> = {
  ro: () => import("@/content/ro/home.json"),
  en: () => import("@/content/en/home.json"),
  it: () => import("@/content/it/home.json"),
};

export async function getHome(locale: Locale): Promise<HomeContent> {
  return (await home[locale]()).default;
}

// Products: one shared file with prices and photos, names per language. The CMS replaces it later.
export type Product = { handle: string; name: string; price: number; image: string; size: number };
type CatalogEntry = { price: number; image: string; size: number; name: Record<Locale, string> };

export async function getProducts(locale: Locale, handles: string[]): Promise<Product[]> {
  const { products } = (await import("@/content/catalog.json")).default as { products: Record<string, CatalogEntry> };
  return handles.flatMap((handle) => {
    const p = products[handle];
    return p ? [{ handle, name: p.name[locale], price: p.price, image: p.image, size: p.size }] : [];
  });
}

export type NavItem = { label: string; href: string; children?: NavItem[] };
export type NavContent = {
  home: string;
  open: string;
  close: string;
  cart: string;
  language: string;
  main: string;
  whatsapp: { label: string; href: string }; // the store's WhatsApp line (same number as the phone)
  sub: string; // name of the mobile button that opens a section's subcategories
  items: NavItem[];
};

const nav: Record<Locale, () => Promise<{ default: NavContent }>> = {
  ro: () => import("@/content/ro/nav.json"),
  en: () => import("@/content/en/nav.json"),
  it: () => import("@/content/it/nav.json"),
};

export async function getNav(locale: Locale): Promise<NavContent> {
  return (await nav[locale]()).default;
}

export type FooterContent = {
  label: string;
  tagline: string;
  contact: { phone: string; phoneHref: string; email: string; hours: string; showroom: string };
  columns: { title: string; links: { label: string; href: string }[] }[];
  sal: { alt: string; href: string }; // ANPC SAL pictogram (Ordinul ANPC 270/2026); SOL was dropped
  company: string; // legal name and registration line, required on Romanian shops
  language: string;
};

const footer: Record<Locale, () => Promise<{ default: FooterContent }>> = {
  ro: () => import("@/content/ro/footer.json"),
  en: () => import("@/content/en/footer.json"),
  it: () => import("@/content/it/footer.json"),
};

export async function getFooter(locale: Locale): Promise<FooterContent> {
  return (await footer[locale]()).default;
}

// The 404 page, in every language at once: it picks one from the address in the browser.
export type NotFoundContent = { title: string; text: string; cta: string };

const notFoundText: Record<Locale, () => Promise<{ default: NotFoundContent }>> = {
  ro: () => import("@/content/ro/not-found.json"),
  en: () => import("@/content/en/not-found.json"),
  it: () => import("@/content/it/not-found.json"),
};

export async function getNotFound(): Promise<Record<Locale, NotFoundContent>> {
  const [ro, en, it] = await Promise.all([notFoundText.ro(), notFoundText.en(), notFoundText.it()]);
  return { ro: ro.default, en: en.default, it: it.default };
}

// Legal pages: terms, returns, warranty, privacy, cookies. Each section is a list of blocks: a paragraph
// (inline links written as [label](href)), a bullet list, or a small table.
export type LegalBlock = string | { list: string[] } | { table: { head: string[]; rows: string[][] } };
export type LegalSection = { id: string; title: string; blocks: LegalBlock[] };
export type LegalContent = {
  meta: { title: string; description: string };
  title: string;
  intro?: string;
  updatedLabel: string; // "Actualizat la"
  updated: string; // ISO date of the last change to the text
  tocLabel: string; // name of the in-page list of sections
  sections: LegalSection[];
};

export const legalPages = ["terms", "returns", "warranty", "privacy", "cookies"] as const;
export type LegalPageName = (typeof legalPages)[number];

export async function getLegal(locale: Locale, page: LegalPageName): Promise<LegalContent> {
  return (await import(`@/content/${locale}/legal/${page}.json`)).default as LegalContent;
}

// The online withdrawal function (OUG 34/2014 art. 11^1, from 19 June 2026): a form, a review step with the
// "confirm withdrawal" button, then the acknowledgement. Below it, the model form and what happens next.
export type WithdrawalContent = Omit<LegalContent, "sections" | "tocLabel"> & {
  form: {
    title: string;
    name: string;
    email: string;
    emailHint: string;
    order: string;
    orderHint: string;
    scope: string;
    scopeAll: string;
    scopeSome: string;
    items: string;
    itemsHint: string;
    iban: string;
    ibanHint: string;
    note: string;
    noteHint: string;
    optional: string;
    review: string; // button to the review step
    reviewTitle: string;
    reviewText: string;
    edit: string;
    confirm: string; // "Confirmă retragerea"
    sending: string;
    doneTitle: string;
    doneText: string; // {email} and {date} are filled in
    errorTitle: string;
    errorText: string;
    errorMail: string; // label of the prefilled e-mail fallback
    mailSubject: string;
    required: string;
  };
  sections: LegalSection[]; // model form, sending the product back, refund
};

export async function getWithdrawal(locale: Locale): Promise<WithdrawalContent> {
  return (await import(`@/content/${locale}/legal/withdrawal.json`)).default as WithdrawalContent;
}
