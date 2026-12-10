import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AtlasMap } from "@/components/atlas-map";
import { getDictionary } from "@/lib/dictionaries";
import { mapboxToken } from "@/lib/env";
import { filtersText, quickFilterText } from "@/lib/filters-text";
import { isLocale, type Locale } from "@/lib/locales";

/** Matches the service's cap per viewport (EventReader.MAX_POINTS). */
const MAX_POINTS = 300;

/**
 * The map page and the events list share one map (components/atlas-map.tsx),
 * so going between them keeps it instead of starting it again. A route group:
 * the addresses stay /map and /events.
 */
export default async function AtlasLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }

  return (
    <>
      {/* It reads the filters from the address and the token per request. */}
      <Suspense fallback={null}>
        <SharedMap locale={locale} />
      </Suspense>
      {children}
    </>
  );
}

/**
 * The token is read per request, as the map page did: a layout is otherwise
 * rendered at build time, where the server's environment is not there.
 */
async function SharedMap({ locale }: { locale: Locale }) {
  await connection();
  const t = getDictionary(locale);
  return (
    <AtlasMap
      locale={locale}
      accessToken={mapboxToken()}
      consent={{
        title: t.map.consentTitle,
        body: t.map.consentBody,
        button: t.map.consentButton,
        privacyLink: t.map.consentPrivacyLink,
      }}
      filtersText={filtersText(t)}
      legal={{ footer: t.footer }}
      unavailable={t.map.unavailable}
      t={{
        quick: quickFilterText(t),
        emptyView: t.map.emptyView,
        tooMany: t.map.tooMany(MAX_POINTS),
        openEvent: t.map.openEvent,
        inView: t.map.inView,
        listLabel: t.map.listLabel,
        search: t.map.search,
        noMatch: t.map.noMatch,
        activityLabels: t.activity,
        priceLabels: t.price,
        noWebgl: t.map.noWebgl,
        noWebglLink: t.map.noWebglLink,
        controls: t.map.controls,
        until: t.event.until,
      }}
    />
  );
}
