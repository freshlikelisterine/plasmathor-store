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
  // How the T6 is made, right after the dark band: three workshop photos (placeholders until the real workshop is photographed).
  handmade: {
    title: string;
    text: string;
    image: { src: string; alt: string; width: number; height: number };
    items: { title: string; text: string; image: string; alt: string }[];
  };
  // The hero product on a dark band. Price is in lei, formatted per language.
  feature: {
    title: string;
    text: string;
    facts: { label: string; value: string }[];
    price: number;
    cta: string;
    href: string;
    alt: string; // describes the T6 whose light changes colour (components/CoilColours)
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

// Products: one shared file with prices, photos and a category, names per language. The CMS replaces it later.
// `from`: the price is the lowest of several options. `soldOut`: none of its options can be ordered.
export type Product = {
  handle: string;
  name: string;
  price: number;
  image: string;
  size: number;
  from?: boolean;
  soldOut?: boolean;
};
type CatalogEntry = {
  price: number;
  image: string;
  size: number;
  category: string;
  from?: boolean;
  soldOut?: boolean;
  name: Record<Locale, string>;
};

async function catalog(): Promise<[string, CatalogEntry][]> {
  const { products } = (await import("@/content/catalog.json")).default as { products: Record<string, CatalogEntry> };
  return Object.entries(products);
}

function toProduct(locale: Locale, handle: string, p: CatalogEntry): Product {
  return {
    handle,
    name: p.name[locale],
    price: p.price,
    image: p.image,
    size: p.size,
    ...(p.from ? { from: true } : {}),
    ...(p.soldOut ? { soldOut: true } : {}),
  };
}

export async function getProducts(locale: Locale, handles: string[]): Promise<Product[]> {
  const products = Object.fromEntries(await catalog());
  return handles.flatMap((handle) => {
    const p = products[handle];
    return p ? [toProduct(locale, handle, p)] : [];
  });
}

// Categories: one shared list (menu order, address per language, children), names and texts per language.
type CollectionDef = { id: string; slug: Record<Locale, string>; all?: boolean; children?: string[] };
export type CollectionsText = {
  count: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }; // "{n} produse"
  sort: { label: string; featured: string; priceAsc: string; priceDesc: string };
  from: string; // "de la {price}"
  soldOut: string;
  everything: string; // first chip in a family: the parent category itself
  more: string; // title of the row of other categories
  collections: Record<string, { title: string; text: string }>;
};

const collectionsText: Record<Locale, () => Promise<{ default: CollectionsText }>> = {
  ro: () => import("@/content/ro/collections.json"),
  en: () => import("@/content/en/collections.json"),
  it: () => import("@/content/it/collections.json"),
};

// Shop labels shared with other pages (the home rows use "from" and "sold out").
export async function getShopText(locale: Locale): Promise<CollectionsText> {
  return (await collectionsText[locale]()).default;
}

async function collectionDefs(): Promise<CollectionDef[]> {
  return ((await import("@/content/collections.json")).default as { collections: CollectionDef[] }).collections;
}

export async function getCollectionSlugs(locale: Locale): Promise<string[]> {
  return (await collectionDefs()).map((c) => c.slug[locale]);
}

export type CollectionPage = {
  id: string;
  title: string;
  text: string;
  products: Product[];
  // The category with its parent and siblings, for the chips under the title; empty when it has none.
  family: { label: string; href: string; current: boolean }[];
  t: CollectionsText;
};

export async function getCollection(locale: Locale, slug: string): Promise<CollectionPage | null> {
  const defs = await collectionDefs();
  const def = defs.find((c) => c.slug[locale] === slug);
  if (!def) return null;
  const t = await getShopText(locale);
  const href = (c: CollectionDef) => `/${locale}/collections/${c.slug[locale]}`;
  const byId = (id: string) => defs.find((c) => c.id === id)!;

  // Products in menu order of their category, then in catalogue order.
  const ids = def.all ? defs.map((c) => c.id) : [def.id, ...(def.children ?? [])];
  const entries = await catalog();
  const products = ids.flatMap((id) =>
    entries.filter(([, p]) => p.category === id).map(([handle, p]) => toProduct(locale, handle, p))
  );

  const parent = def.children ? def : defs.find((c) => c.children?.includes(def.id));
  const family = parent
    ? [
        { label: t.everything, href: href(parent), current: parent === def },
        ...parent.children!.map((id) => {
          const c = byId(id);
          return { label: t.collections[id].title, href: href(c), current: c === def };
        }),
      ]
    : [];

  return { id: def.id, ...t.collections[def.id], products, family, t };
}

// Product pages: one per catalogue entry, at the same handle in every language.
export type ProductText = {
  quantity: string;
  decrease: string;
  increase: string;
  add: string;
  added: string;
  options: string; // products with options, until their options are on the page: help by phone or WhatsApp
  optionsCta: string;
  optionsHref: string;
  perks: { icon: string; text: string; href?: string }[];
  related: string;
  pairs: string; // heading of the hand-picked row ("Goes well with")
  showroom: string;
  showroomHref: string;
  details: string;
  detailsAsk: string;
  detailsCta: string;
};

// The story told under the buy area: content/<locale>/stories.json, per handle. Every part is optional and a
// section shows only when its part is there, so a product with no story gets the plain page.
type StoryEntry = {
  showroom?: boolean; // link to the Bucharest showroom under the buy area
  summary?: string;
  mood?: { image: string; width: number; height: number; alt: string; line: string };
  handmade?: string; // the intro line; title and the three steps come from the home page
  light?: string[]; // names of the five T6 light colours; the app texts come from the home page
  details?: { label: string; value: string }[];
  pairs?: string[]; // handles
};
export type ProductStory = {
  showroom?: boolean;
  summary?: string;
  mood?: StoryEntry["mood"];
  handmade?: { title: string; text: string; items: HomeContent["handmade"]["items"] };
  light?: { colours: string[]; app: HomeContent["app"] };
  details?: StoryEntry["details"];
};
export type ProductPage = {
  product: Product;
  category: { title: string; href: string };
  categoryText: string;
  related: Product[]; // the story's pairs if it has them, else same category first, then its siblings; at most four
  paired: boolean; // related = the story's hand-picked pairs
  story: ProductStory;
  service: HomeContent["service"];
  t: ProductText;
  shop: CollectionsText;
};

const productText: Record<Locale, () => Promise<{ default: ProductText }>> = {
  ro: () => import("@/content/ro/product.json"),
  en: () => import("@/content/en/product.json"),
  it: () => import("@/content/it/product.json"),
};

const stories: Record<Locale, () => Promise<{ default: Record<string, StoryEntry | string> }>> = {
  ro: () => import("@/content/ro/stories.json"),
  en: () => import("@/content/en/stories.json"),
  it: () => import("@/content/it/stories.json"),
};

export async function getProductHandles(): Promise<string[]> {
  return (await catalog()).map(([handle]) => handle);
}

export async function getProductPage(locale: Locale, handle: string): Promise<ProductPage | null> {
  const [entries, defs, t, shop, storyFile, homeText] = await Promise.all([
    catalog(),
    collectionDefs(),
    productText[locale](),
    getShopText(locale),
    stories[locale](),
    getHome(locale),
  ]);
  const entry = entries.find(([h]) => h === handle);
  if (!entry) return null;
  const p = entry[1];
  const def = defs.find((c) => c.id === p.category)!;
  const parent = defs.find((c) => c.children?.includes(def.id));
  const raw = storyFile.default[handle];
  const st: StoryEntry = typeof raw === "object" ? raw : {};
  const sellable = ([h, e]: [string, CatalogEntry]) => h !== handle && !e.soldOut;
  const pairs = (st.pairs ?? []).flatMap((h) => entries.filter((e) => e[0] === h && sellable(e)));
  const order = [def.id, ...(parent?.children ?? []).filter((id) => id !== def.id)];
  const related = (pairs.length ? pairs : order.flatMap((id) => entries.filter((e) => e[1].category === id && sellable(e))))
    .slice(0, 4)
    .map(([h, e]) => toProduct(locale, h, e));
  const { handmade, app } = homeText;
  return {
    product: toProduct(locale, handle, p),
    category: { title: shop.collections[def.id].title, href: `/${locale}/collections/${def.slug[locale]}` },
    categoryText: shop.collections[def.id].text,
    related,
    paired: pairs.length > 0,
    story: {
      showroom: st.showroom,
      summary: st.summary,
      mood: st.mood,
      handmade: st.handmade ? { title: handmade.title, text: st.handmade, items: handmade.items } : undefined,
      light: st.light ? { colours: st.light, app } : undefined,
      details: st.details,
    },
    service: homeText.service,
    t: t.default,
    shop,
  };
}

// The cart drawer: its labels, and every product it may hold (name, price, photo), so a saved cart always
// shows today's prices. Products with options ("from") or sold out cannot be added from a card.
export type CartText = {
  title: string;
  open: string;
  close: string;
  count: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
  empty: string;
  emptyCta: string;
  add: string;
  added: string;
  view: string; // the "added" notice's link that opens the drawer
  dismiss: string;
  remove: string;
  quantity: string;
  decrease: string;
  increase: string;
  subtotal: string;
  shipping: string;
  checkout: string;
};
export type CartProduct = { name: string; price: number; image: string; size: number };
export type CartContent = {
  text: CartText;
  products: Record<string, CartProduct>;
  shopHref: string; // the empty cart's link: all products
  checkoutHref: string;
};

const cartText: Record<Locale, () => Promise<{ default: CartText }>> = {
  ro: () => import("@/content/ro/cart.json"),
  en: () => import("@/content/en/cart.json"),
  it: () => import("@/content/it/cart.json"),
};

export async function getCart(locale: Locale): Promise<CartContent> {
  const [text, entries, defs] = await Promise.all([cartText[locale](), catalog(), collectionDefs()]);
  const products = Object.fromEntries(
    entries
      .filter(([, p]) => !p.from && !p.soldOut)
      .map(([handle, p]) => [handle, { name: p.name[locale], price: p.price, image: p.image, size: p.size }])
  );
  const all = defs.find((c) => c.all)!;
  return {
    text: text.default,
    products,
    shopHref: `/${locale}/collections/${all.slug[locale]}`,
    checkoutHref: `/${locale}/checkout`,
  };
}

export type NavItem ={ label: string; href: string; children?: NavItem[] };
export type NavContent = {
  home: string;
  open: string;
  close: string;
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

// Checkout: every label of the page in one file per language (the Romanian file is the reference shape).
// The order button reads "Comandă cu obligație de plată" (OUG 34/2014 art. 6 para. 9).
export type CheckoutText = typeof import("@/content/ro/checkout.json");

const checkoutText: Record<Locale, () => Promise<{ default: CheckoutText }>> = {
  ro: () => import("@/content/ro/checkout.json"),
  en: () => import("@/content/en/checkout.json"),
  it: () => import("@/content/it/checkout.json"),
};

export async function getCheckout(locale: Locale): Promise<CheckoutText> {
  return (await checkoutText[locale]()).default;
}
