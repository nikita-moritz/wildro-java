import { SiteFooter } from "@/components/site-footer";
import { getDictionary } from "@/lib/dictionaries";
import { DEFAULT_LOCALE, isLocale } from "@/lib/locales";

/**
 * The account's pages end in the footer (owner's call, 2026-12-11): with the home
 * page, the one place the legal links sit in a footer. Everywhere they are also in
 * the header's menu (site-header.tsx). Once here instead of in each page.
 */
export default async function AccountLayout({ children, params }: LayoutProps<"/[locale]/account">) {
  const { locale: segment } = await params;
  const locale = isLocale(segment) ? segment : DEFAULT_LOCALE;
  return (
    <>
      {children}
      <SiteFooter locale={locale} t={getDictionary(locale)} />
    </>
  );
}
