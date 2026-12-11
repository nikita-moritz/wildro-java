import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { eventCardText } from "@/components/event-list-item";
import { EventSections } from "@/components/event-sections";
import { EventsPanel } from "@/components/events-panel";
import { Notice } from "@/components/own/notice";
import { myCommunities } from "@/lib/communities";
import { getDictionary } from "@/lib/dictionaries";
import { isEmptyFilter, parseFilter } from "@/lib/feed-filter";
import { searchWords } from "@/lib/highlight";
import { isLocale } from "@/lib/locales";
import { requestTime } from "@/lib/request-time";
import { routes } from "@/lib/routes";
import { listMyEvents } from "@/lib/saved";
import { requireSignedIn } from "@/lib/signed-in-page";

export async function generateMetadata({ params }: PageProps<"/[locale]/events/mine">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return { title: getDictionary(locale).own.myEventsTitle, robots: { index: false, follow: false } };
}

export const instant = false;

/**
 * One person's events (owner's call, 2026-12-11, the same tab as the others):
 * what they wrote, drafts included and marked, and what their groups show, in
 * one list with every tab's filters and order. Their groups themselves are on
 * the groups page.
 */
export default async function MyEventsPage({ params, searchParams }: PageProps<"/[locale]/events/mine">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);
  const filter = parseFilter(await searchParams);
  const session = await requireSignedIn(locale, routes.myEvents(locale));
  const standings = session ? await myCommunities(session.jwt) : null;
  const groups = (standings ?? []).filter((standing) => standing.status === "ACTIVE").map((standing) => standing.id);
  const events = session ? await listMyEvents(session.jwt, locale, groups, filter) : null;
  const now = await requestTime();

  return (
    <main className="relative isolate flex flex-1 flex-col">
      <EventsPanel current="mine" locale={locale} t={t} title={t.own.myEventsTitle} action={routes.myEvents(locale)} filter={filter}>
        {events === null || standings === null ? <Notice text={t.auth.unavailable} tone="alert" /> : null}
        {events !== null && (
          <EventSections
            items={events.map(({ card, status }) => ({
              event: card,
              state:
                status === "PUBLISHED"
                  ? undefined
                  : { label: t.own[`status${status}`], unlisted: status === "DRAFT" || status === "SUSPENDED" },
            }))}
            now={now}
            locale={locale}
            text={eventCardText(t)}
            words={searchWords(filter.q)}
            pastLabel={t.own.sectionPast}
            empty={isEmptyFilter(filter) ? t.own.empty : t.feed.filteredEmpty}
          />
        )}
      </EventsPanel>
    </main>
  );
}
