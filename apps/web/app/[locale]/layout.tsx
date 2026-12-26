import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { locales, isLocale } from "@/lib/i18n";
import { getCart, getFooter, getNav } from "@/lib/content";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { CartProvider } from "@/components/Cart";
import { sans } from "@/lib/fonts";
import "../globals.css";

export const dynamicParams = false;
// Saving a product renews every page at once; this catches the rest, such as the last piece being sold.
export const revalidate = 60;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [nav, footer, cart] = await Promise.all([getNav(locale), getFooter(locale), getCart(locale)]);

  return (
    <html lang={locale} className={sans.variable}>
      <body>
        <CartProvider cart={cart} locale={locale}>
          <SiteNav nav={nav} locale={locale} />
          {children}
          <SiteFooter footer={footer} locale={locale} />
        </CartProvider>
      </body>
    </html>
  );
}
