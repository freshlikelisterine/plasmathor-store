import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Inter_Tight } from "next/font/google";
import { locales, isLocale } from "@/lib/i18n";
import { getFooter, getNav } from "@/lib/content";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import "../globals.css";

// Placeholder typeface; final pair still to be chosen.
const sans = Inter_Tight({ subsets: ["latin", "latin-ext"], weight: ["300", "400", "500"], variable: "--font-sans" });

export const dynamicParams = false;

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
  const [nav, footer] = await Promise.all([getNav(locale), getFooter(locale)]);

  return (
    <html lang={locale} className={sans.variable}>
      <body>
        <SiteNav nav={nav} locale={locale} />
        {children}
        <SiteFooter footer={footer} locale={locale} />
      </body>
    </html>
  );
}
