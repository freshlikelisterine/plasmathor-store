import { salePrice, type ProductState, type Sale } from "./sale";
import { productStates } from "./server/products";
import { formatLei } from "./format";
import { drawings, type DrawingKind } from "@/components/Drawing";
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
  // The pendants, one at a time, hanging over a ground in their own colour (components/PendantStage).
  pendants: { title: string; text: string; label: string; cta: string; all: string; href: string; products: string[] };
  // A lit pyramid filling the band, in the light you pick (components/RoomLight); its photos come from its story.
  room: { title: string; text: string; cta: string; alt: string; product: string };
  // The hero product on a dark band. Price is in lei, formatted per language.
  feature: {
    title: string;
    text: string;
    price: number;
    cta: string;
    href: string;
    alt: string; // describes the T6 whose light changes colour (components/CoilShow)
  };
  // Three places a piece can go, each leading to its category; `cheapest` = the handle whose price is shown as "from".
  places: { title: string; items: { title: string; text: string; image: string; alt: string; href: string; cheapest: string }[] };
  // The round paintings hung on a pale wall (components/PaintingWall); each needs its cut-out in the catalogue's `round`.
  wall: { title: string; text: string; cta: string; href: string; products: string[] };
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

// Products: one shared file with prices, photos and a category, names per language. Price and availability can be changed in the admin.
// `from`: the price is the lowest of several options. `soldOut`: none of its options can be ordered.
export type Product = {
  handle: string;
  name: string;
  price: number;
  oldPrice?: number; // before a reduction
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
  gallery?: string[]; // every photo of it, the main one first; without it, just `image`
  swatch?: string; // a small square crop centred on the piece, for its swatch
  family?: string; // the same piece in other colours or finishes: each is its own product, shown as swatches
  label?: Text; // its name among its family; else the end of `name`
  round?: string; // a round painting cut out on transparent, for the wall on the home page
  options?: string; // the choices it needs before it can be bought: a key of the file's `options`
  stage?: { image: string; ground: string; tone: string }; // home page: the cut-out photo, the ground behind it, its name's colour on it
  tone?: string; // its main colour (CSS), for highlights that take the piece's own colour
  name: Record<Locale, string>;
  // Not in the file: set in the admin.
  filePrice?: number;
  normalPrice?: number;
  oldPrice?: number; // crossed out in the store while the product is reduced
  sale?: Sale;
  markedSoldOut?: boolean;
  stock?: number;
  hidden?: boolean;
};

// Choices that do not change the price (size, plasma): one row of pills each on the product page.
export type OptionGroup = {
  id: string;
  label: string;
  ask: string; // shown when "Add to cart" is pressed without a choice
  hint?: string;
  even?: boolean; // short values of one length: one row of equal buttons, showing `short`
  values: { id: string; label: string; short?: string }[];
};
type Text = string | Record<Locale, string>; // the same in every language, or one per language
type OptionGroupEntry = {
  id: string;
  label: Text;
  ask: Text;
  hint?: Text;
  even?: boolean;
  values: { id: string; label: Text; short?: string }[];
};

async function optionSets(locale: Locale): Promise<Record<string, OptionGroup[]>> {
  const { options } = (await import("@/content/catalog.json")).default as { options: Record<string, OptionGroupEntry[]> };
  const say = (text: Text) => (typeof text === "string" ? text : text[locale]);
  return Object.fromEntries(
    Object.entries(options).map(([key, groups]) => [
      key,
      groups.map((g) => ({
        id: g.id,
        label: say(g.label),
        ask: say(g.ask),
        ...(g.hint ? { hint: say(g.hint) } : {}),
        ...(g.even ? { even: true } : {}),
        values: g.values.map((v) => ({ id: v.id, label: say(v.label), ...(v.short ? { short: v.short } : {}) })),
      })),
    ])
  );
}

// What is asked now, the normal price, and the old price to cross out while it is reduced.
function prices(file: number, st: ProductState): Pick<CatalogEntry, "price" | "normalPrice" | "oldPrice" | "sale"> {
  const normalPrice = st.price_bani === null ? file : st.price_bani / 100;
  if (!st.sale_kind || !st.sale_value) return { price: normalPrice, normalPrice };
  const sale = { kind: st.sale_kind, value: st.sale_value };
  const price = salePrice(normalPrice, sale);
  const was = (st.sale_was_bani ?? 0) / 100;
  return { price, normalPrice, sale, ...(was > price ? { oldPrice: was } : {}) };
}

// The file, with what the admin has changed laid over it: price, stock, sold out, hidden.
async function everyProduct(): Promise<[string, CatalogEntry][]> {
  const { products } = (await import("@/content/catalog.json")).default as { products: Record<string, CatalogEntry> };
  const states = await productStates();
  return Object.entries(products).map(([handle, p]) => {
    const st = states[handle];
    if (!st) return [handle, p];
    return [
      handle,
      {
        ...p,
        ...prices(p.price, st),
        filePrice: p.price,
        ...(st.sold_out || (st.stock !== null && st.stock <= 0) ? { soldOut: true, markedSoldOut: st.sold_out } : {}),
        ...(st.stock !== null ? { stock: st.stock } : {}),
        ...(st.hidden ? { hidden: true } : {}),
      },
    ];
  });
}

// The products on sale or sold out; the store never shows a hidden one.
async function catalog(): Promise<[string, CatalogEntry][]> {
  return (await everyProduct()).filter(([, p]) => !p.hidden);
}

// Every product with its category, hidden ones too, in menu order: for the admin.
export type ShopProduct = Product & {
  category: string;
  categoryName: string;
  family?: string;
  filePrice: number;
  normalPrice: number;
  sale: Sale | null;
  hidden: boolean;
  markedSoldOut: boolean; // by hand, not because the stock ran out
  stock: number | null;
};
export async function getShopProducts(locale: Locale): Promise<ShopProduct[]> {
  const [entries, defs, text] = await Promise.all([everyProduct(), collectionDefs(), getShopText(locale)]);
  return defs.flatMap(({ id }) =>
    entries
      .filter(([, p]) => p.category === id)
      .map(([handle, p]) => ({
        ...toProduct(locale, handle, p),
        category: id,
        categoryName: text.collections[id]?.title ?? id,
        ...(p.family ? { family: p.family } : {}),
        filePrice: p.filePrice ?? p.price,
        normalPrice: p.normalPrice ?? p.price,
        sale: p.sale ?? null,
        hidden: p.hidden ?? false,
        markedSoldOut: p.markedSoldOut ?? false,
        stock: p.stock ?? null,
      }))
  );
}

function toProduct(locale: Locale, handle: string, p: CatalogEntry): Product {
  return {
    handle,
    name: p.name[locale].replace(/(\d) (cm|mm|ml)\b/g, "$1\u00a0$2"), // a size never breaks from its unit
    price: p.price,
    image: p.image,
    size: p.size,
    ...(p.oldPrice ? { oldPrice: p.oldPrice } : {}),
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
type HeadPhoto = { src: string; width: number; height: number };
type CollectionDef = { id: string; slug: Record<Locale, string>; photo?: HeadPhoto; all?: boolean; children?: string[] };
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
  photo?: HeadPhoto; // beside the title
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

  return { id: def.id, ...t.collections[def.id], photo: def.photo, products, family, t };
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
  photos: string; // the thumbnails' label for screen readers
  colour: string; // the swatch row's label, before the chosen colour's name
};

// The story told under the buy area: content/<locale>/stories.json, per handle. Every part is optional and a
// section shows only when its part is there, so a product with no story gets the plain page.
type StoryEntry = {
  showroom?: boolean; // link to the Bucharest showroom under the buy area
  summary?: string;
  wide?: boolean; // much wider than tall in its photos (a bracelet), so small screens trim the white above and below
  mood?: { image: string; width: number; height: number; alt: string; line: string };
  about?: { title: string; text: string[]; image: string; width: number; height: number; alt: string }; // what it is: photo + a few paragraphs
  handmade?: string; // the intro line; title and the three steps come from the home page
  light?: string[]; // names of the five T6 light colours; the app texts come from the home page
  details?: { label: string; value: string }[];
  measure?: string; // its size across, drawn under the details title ("44 mm")
  drawing?: string; // the line drawing the details sit round: one of `drawings` in components/Drawing, else the torus (which shows only with `measure`)
  option?: string; // the swatch row's label for this family ("Stone"), instead of "Colour"
  named?: boolean; // swatches as buttons with the name written out: for models, where a photo alone does not say enough
  // The family's models in a table, one column each; `values` keyed by handle.
  compare?: { title: string; text?: string; rows: { label: string; values: Record<string, string> }[] };
  // The piece photographed in its light colours, with a picker; on the dark band or on white.
  lights?: {
    title: string;
    text: string;
    label: string;
    width: number;
    height: number;
    dark?: boolean;
    frames: { image: string; name: string; led: string }[];
  };
  closer?: { title: string; text: string; wide?: boolean; items: HomeContent["handmade"]["items"] }; // three parts of it, photo and a line each
  // One card per piece of the family: what it is made with and a line about it, keyed by handle.
  choices?: { title: string; text?: string; items: Record<string, { made: string; text: string }> };
  idea?: { title: string; text: string[]; people: { name: string; text: string }[]; note?: string }; // the thinking behind it
  pairs?: string[]; // handles
};
export type StoryChoice = ProductOption & { made: string; text: string };
export type ProductStory = {
  showroom?: boolean;
  summary?: string;
  wide?: boolean;
  mood?: StoryEntry["mood"];
  about?: StoryEntry["about"];
  handmade?: { title: string; text: string; items: HomeContent["handmade"]["items"] };
  light?: { colours: string[]; app: HomeContent["app"] };
  details?: StoryEntry["details"];
  measure?: string;
  drawing: DrawingKind;
  option?: string;
  named?: boolean;
  compare?: {
    title: string;
    text?: string;
    models: (ProductOption & { price: number })[];
    rows: { label: string; values: string[] }[]; // in the models' order
  };
  lights?: StoryEntry["lights"];
  closer?: StoryEntry["closer"];
  choices?: { title: string; text?: string; items: StoryChoice[] };
  idea?: StoryEntry["idea"];
};
// One swatch: a sister product in another colour. `label` = the part of its name after the last comma.
export type ProductOption = { handle: string; label: string; image: string; photo: string; tone?: string; soldOut?: boolean };

export type ProductPage = {
  product: Product;
  category: { title: string; href: string };
  categoryText: string;
  gallery: string[]; // its photos for the big photo and thumbnails, the main one first
  options: ProductOption[]; // every colour of its family, itself included, in catalogue order; empty if it has none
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
  return (await everyProduct()).map(([handle]) => handle); // hidden ones too: their page is there again once they are shown
}

function optionLabel(name: string): string {
  const part = name.slice(name.lastIndexOf(",") + 1).trim();
  return part.charAt(0).toLocaleUpperCase() + part.slice(1);
}

// The home page's pendant band: each colour with its cut-out photo, ground and link.
export type StagePendant = {
  handle: string;
  name: string;
  label: string;
  price: string;
  oldPrice?: string;
  href: string;
  image: string;
  swatch: string;
  ground: string;
  tone: string;
};
export async function getStagePendants(locale: Locale, handles: string[]): Promise<StagePendant[]> {
  const products = Object.fromEntries(await catalog());
  return handles.flatMap((handle) => {
    const p = products[handle];
    if (!p?.stage) return [];
    const name = p.name[locale];
    return [
      {
        handle,
        name,
        label: optionLabel(name),
        price: formatLei(p.price, locale),
        ...(p.oldPrice ? { oldPrice: formatLei(p.oldPrice, locale) } : {}),
        href: `/${locale}/products/${handle}`,
        swatch: p.swatch ?? p.image,
        ...p.stage,
      },
    ];
  });
}

// The home page's wall: each painting with its cut-out, name and link.
export type WallPainting = { handle: string; name: string; image: string; href: string };
export async function getWall(locale: Locale, handles: string[]): Promise<WallPainting[]> {
  const products = Object.fromEntries(await catalog());
  return handles.flatMap((handle) => {
    const p = products[handle];
    if (!p?.round) return [];
    const name = (typeof p.label === "object" ? p.label[locale] : p.label) ?? p.name[locale];
    return [{ handle, name, image: p.round, href: `/${locale}/products/${handle}` }];
  });
}

// A piece's photos in its light colours, from its story.
export type StoryLights = NonNullable<StoryEntry["lights"]>;
export async function getLights(locale: Locale, handle: string): Promise<StoryLights | undefined> {
  const story = (await stories[locale]()).default[handle];
  return typeof story === "object" ? story.lights : undefined;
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
  // Its own story laid over its family's (stories.json is keyed by handle or by family).
  const own = typeof raw === "object" ? raw : undefined;
  const shared = p.family ? storyFile.default[p.family] : undefined;
  const st: StoryEntry = { ...(typeof shared === "object" ? shared : {}), ...own };
  const family = p.family ? entries.filter(([, e]) => e.family === p.family) : [];
  const options = family.map(([h, e]) => ({
    handle: h,
    label: (typeof e.label === "object" ? e.label[locale] : e.label) ?? optionLabel(e.name[locale]),
    image: e.swatch ?? e.image,
    photo: e.image,
    ...(e.tone ? { tone: e.tone } : {}),
    ...(e.soldOut ? { soldOut: true } : {}),
  }));
  // Its own colours are in the swatches, so the row below shows other pieces.
  const sellable = ([h, e]: [string, CatalogEntry]) => h !== handle && !e.soldOut && !(p.family && e.family === p.family);
  const pairs = (st.pairs ?? []).flatMap((h) => entries.filter((e) => e[0] === h && sellable(e)));
  const order = [def.id, ...(parent?.children ?? []).filter((id) => id !== def.id)];
  const related = (pairs.length ? pairs : order.flatMap((id) => entries.filter((e) => e[1].category === id && sellable(e))))
    .slice(0, 4)
    .map(([h, e]) => toProduct(locale, h, e));
  const { handmade, app } = homeText;
  return {
    product: toProduct(locale, handle, p),
    gallery: p.gallery ?? [p.image],
    options,
    category: { title: shop.collections[def.id].title, href: `/${locale}/collections/${def.slug[locale]}` },
    categoryText: shop.collections[def.id].text,
    related,
    paired: pairs.length > 0,
    story: {
      showroom: st.showroom,
      summary: st.summary,
      wide: st.wide,
      mood: st.mood,
      about: st.about,
      handmade: st.handmade ? { title: handmade.title, text: st.handmade, items: handmade.items } : undefined,
      light: st.light ? { colours: st.light, app } : undefined,
      details: st.details,
      measure: st.measure,
      drawing: drawings.find((d) => d === st.drawing) ?? "torus",
      option: st.option,
      named: st.named,
      compare: st.compare
        ? {
            title: st.compare.title,
            text: st.compare.text,
            models: options.map((o, i) => ({ ...o, price: family[i][1].price })),
            rows: st.compare.rows.map((r) => ({ label: r.label, values: options.map((o) => r.values[o.handle] ?? "") })),
          }
        : undefined,
      lights: st.lights,
      closer: st.closer,
      choices: st.choices
        ? {
            title: st.choices.title,
            text: st.choices.text,
            items: options.flatMap((o) => (st.choices!.items[o.handle] ? [{ ...o, ...st.choices!.items[o.handle] }] : [])),
          }
        : undefined,
      idea: st.idea,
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
export type CartProduct = { name: string; price: number; image: string; size: number; options?: string; stock?: number }; // stock = pieces left, when they are counted
export type CartContent = {
  text: CartText;
  products: Record<string, CartProduct>;
  options: Record<string, OptionGroup[]>; // the choices a product's `options` points at
  shopHref: string; // the empty cart's link: all products
  checkoutHref: string;
};

const cartText: Record<Locale, () => Promise<{ default: CartText }>> = {
  ro: () => import("@/content/ro/cart.json"),
  en: () => import("@/content/en/cart.json"),
  it: () => import("@/content/it/cart.json"),
};

export async function getCart(locale: Locale): Promise<CartContent> {
  const [text, entries, defs, options] = await Promise.all([
    cartText[locale](),
    catalog(),
    collectionDefs(),
    optionSets(locale),
  ]);
  const products = Object.fromEntries(
    entries
      .filter(([, p]) => !p.from && !p.soldOut)
      .map(([handle, p]) => [
        handle,
        {
          name: p.name[locale],
          price: p.price,
          image: p.image,
          size: p.size,
          ...(p.options ? { options: p.options } : {}),
          ...(p.stock !== undefined ? { stock: p.stock } : {}),
        },
      ])
  );
  const all = defs.find((c) => c.all)!;
  return {
    text: text.default,
    products,
    options,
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

// The contact page: its labels only; the phone, address and hours come from the footer and the home page's showroom.
export type ContactText = typeof import("@/content/ro/contact.json");

const contactText: Record<Locale, () => Promise<{ default: ContactText }>> = {
  ro: () => import("@/content/ro/contact.json"),
  en: () => import("@/content/en/contact.json"),
  it: () => import("@/content/it/contact.json"),
};

export async function getContact(locale: Locale): Promise<ContactText> {
  return (await contactText[locale]()).default;
}

// The About page; its category cards take name, photo and address from content/collections.json.
export type AboutText = typeof import("@/content/ro/about.json");

const aboutText: Record<Locale, () => Promise<{ default: AboutText }>> = {
  ro: () => import("@/content/ro/about.json"),
  en: () => import("@/content/en/about.json"),
  it: () => import("@/content/it/about.json"),
};

export type AboutCard = { title: string; text: string; href: string; photo?: HeadPhoto };
export async function getAbout(locale: Locale): Promise<{ t: AboutText; cards: AboutCard[] }> {
  const [t, defs, shop] = await Promise.all([aboutText[locale](), collectionDefs(), getShopText(locale)]);
  const cards = t.default.range.items.map(({ collection, text }) => {
    const def = defs.find((c) => c.id === collection)!;
    return {
      title: shop.collections[def.id].title,
      text,
      href: `/${locale}/collections/${def.slug[locale]}`,
      photo: def.photo,
    };
  });
  return { t: t.default, cards };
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
