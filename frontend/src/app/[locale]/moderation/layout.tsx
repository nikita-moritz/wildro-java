import { FLOATING_LEGAL_ISLAND, LegalIsland } from "@/components/legal-island";
import { getDictionary } from "@/lib/dictionaries";
import { DEFAULT_LOCALE, isLocale } from "@/lib/locales";

/**
 * Every page of the moderation has no footer: the imprint floats, one click away
 * (§ 5 DDG). Once here instead of in each page.
 */
export default async function ModerationLayout({ children, params }: LayoutProps<"/[locale]/moderation">) {
  const { locale: segment } = await params;
  const locale = isLocale(segment) ? segment : DEFAULT_LOCALE;
  return (
    <>
      {children}
      <LegalIsland locale={locale} t={getDictionary(locale)} className={FLOATING_LEGAL_ISLAND} />
    </>
  );
}
