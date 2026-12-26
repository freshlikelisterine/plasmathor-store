import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getCheckout } from "@/lib/content";
import { storeSettings } from "@/lib/server/settings";
import { Checkout } from "@/components/Checkout";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getCheckout(locale);
  return { title: t.meta.title, description: t.meta.description, robots: { index: false } };
}

// The checkout: the cart lives in the browser, so the whole page is drawn there.
export default async function CheckoutPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, settings] = await Promise.all([getCheckout(locale), storeSettings()]);
  return <Checkout t={t} locale={locale} settings={settings} />;
}
