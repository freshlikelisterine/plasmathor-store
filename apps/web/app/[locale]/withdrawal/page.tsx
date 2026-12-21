import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getWithdrawal } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { LegalLayout } from "@/components/LegalPage";
import { WithdrawalForm } from "@/components/WithdrawalForm";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const c = await getWithdrawal(locale);
  return { title: c.meta.title, description: c.meta.description };
}

// The withdrawal function the law asks for (OUG 34/2014 art. 11^1): linked from every page's footer.
export default async function Withdrawal({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const c = await getWithdrawal(locale);
  return (
    <LegalLayout
      title={c.title}
      intro={c.intro}
      updated={`${c.updatedLabel} ${formatDate(c.updated, locale)}`}
      sections={c.sections}
    >
      <WithdrawalForm t={c.form} locale={locale} />
    </LegalLayout>
  );
}
