"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { FLOATING_LEGAL_ISLAND, LegalIsland } from "@/components/legal-island";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/dictionaries";
import { DEFAULT_LOCALE, isLocale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { tip } from "@/lib/tip";

/** A not-found file receives no params, so the language comes from the address. */
export default function NotFound() {
  const params = useParams<{ locale?: string }>();
  const locale = params.locale && isLocale(params.locale) ? params.locale : DEFAULT_LOCALE;
  const t = getDictionary(locale);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-4 px-4 py-24">
      {/* The page that failed set no title of its own; without this the tab showed the home page's. */}
      <title>{`${t.notFound.title} · ${t.site.name}`}</title>
      <h1 className="text-3xl font-semibold tracking-tight">{t.notFound.title}</h1>
      <p className="text-muted-foreground">{t.notFound.body}</p>
      <Button asChild size="lg" {...tip("notFoundBack")}>
        <Link href={routes.feed(locale)}>{t.notFound.back}</Link>
      </Button>
      {/* No footer here: the imprint floats, one click away (§ 5 DDG). */}
      <LegalIsland locale={locale} t={t} className={FLOATING_LEGAL_ISLAND} />
    </main>
  );
}
