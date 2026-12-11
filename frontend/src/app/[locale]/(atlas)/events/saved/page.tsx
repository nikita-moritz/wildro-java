import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { eventCardText } from "@/components/event-list-item";
import { EventSections } from "@/components/event-sections";
import { EventsPanel } from "@/components/events-panel";
import { Notice } from "@/components/own/notice";
import { getDictionary } from "@/lib/dictionaries";
import { isEmptyFilter, parseFilter } from "@/lib/feed-filter";
import { searchWords } from "@/lib/highlight";
import { isLocale } from "@/lib/locales";
import { requestTime } from "@/lib/request-time";
import { routes } from "@/lib/routes";
import { listSaved } from "@/lib/saved";
import { requireSignedIn } from "@/lib/signed-in-page";

export async function generateMetadata({ params }: PageProps<"/[locale]/events/saved">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return { title: getDictionary(locale).saved.title, robots: { index: false, follow: false } };
}

export const instant = false;

/** The events one saved (owner's call, 2026-12-11), with every tab's filters and order. */
export default async function SavedPage({ params, searchParams }: PageProps<"/[locale]/events/saved">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);
  const filter = parseFilter(await searchParams);
  const session = await requireSignedIn(locale, routes.saved(locale));
  const events = session ? await listSaved(session.jwt, locale, filter) : null;
  const now = await requestTime();

  return (
    <main className="relative isolate flex flex-1 flex-col">
      <EventsPanel current="saved" locale={locale} t={t} title={t.saved.title} action={routes.saved(locale)} filter={filter}>
        {events === null ? (
          <Notice text={t.auth.unavailable} tone="alert" />
        ) : (
          <EventSections
            items={events.map((event) => ({ event }))}
            now={now}
            locale={locale}
            text={eventCardText(t)}
            words={searchWords(filter.q)}
            pastLabel={t.saved.past}
            empty={isEmptyFilter(filter) ? t.saved.empty : t.feed.filteredEmpty}
          />
        )}
      </EventsPanel>
    </main>
  );
}
