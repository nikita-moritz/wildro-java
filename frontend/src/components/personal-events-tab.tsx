import type { Metadata } from "next";

import { eventCardText } from "@/components/event-list-item";
import { EventCards, type ListedEvent } from "@/components/event-cards";
import { EventsPanel } from "@/components/events-panel";
import { Notice } from "@/components/own/notice";
import { myCommunities } from "@/lib/communities";
import { getDictionary, type Dictionary } from "@/lib/dictionaries";
import { isEmptyFilter, parseFilter, type FeedFilter } from "@/lib/feed-filter";
import { searchWords } from "@/lib/highlight";
import type { Locale } from "@/lib/locales";
import { requestTime } from "@/lib/request-time";
import { eventsTab, type EventsWhen } from "@/lib/routes";
import { listMyEvents, listSaved } from "@/lib/saved";
import { requireSignedIn } from "@/lib/signed-in-page";

type Personal = "mine" | "saved";

function titleOf(t: Dictionary, tab: Personal, when: EventsWhen): string {
  const title = tab === "mine" ? t.own.myEventsTitle : t.saved.title;
  return when === "past" ? `${title} · ${t.eventsNav.past}` : title;
}

export function personalTabMetadata(locale: Locale, tab: Personal, when: EventsWhen): Metadata {
  return { title: titleOf(getDictionary(locale), tab, when), robots: { index: false, follow: false } };
}

/** One's own events and the public ones of one's groups, with each own event's state. */
async function mine(jwt: string, locale: Locale, filter: FeedFilter, t: Dictionary): Promise<ListedEvent[] | null> {
  const standings = await myCommunities(jwt);
  if (standings === null) {
    return null;
  }
  const groups = standings.filter((standing) => standing.status === "ACTIVE").map((standing) => standing.id);
  const events = await listMyEvents(jwt, locale, groups, filter);
  return (
    events?.map(({ card, status }) => ({
      event: card,
      state:
        status === "PUBLISHED"
          ? undefined
          : { label: t.own[`status${status}`], unlisted: status === "DRAFT" || status === "SUSPENDED" },
    })) ?? null
  );
}

/**
 * The two personal tabs, ahead or over (owner's call, 2026-12-11): one's own
 * events, drafts included and marked, with what one's groups show; and the
 * saved ones. Every tab's search, filters and order; past ones in black and white.
 */
export async function PersonalEventsTab({
  tab,
  when,
  locale,
  query,
}: {
  tab: Personal;
  when: EventsWhen;
  locale: Locale;
  query: Record<string, string | string[] | undefined>;
}) {
  const t = getDictionary(locale);
  const filter = parseFilter(query);
  const session = await requireSignedIn(locale, eventsTab(locale, tab, when));
  const items = session
    ? tab === "mine"
      ? await mine(session.jwt, locale, filter, t)
      : (await listSaved(session.jwt, locale, filter))?.map((event) => ({ event })) ?? null
    : null;
  const now = await requestTime();
  const empty = !isEmptyFilter(filter) ? t.feed.filteredEmpty : when === "past" ? t.archive.empty : tab === "mine" ? t.own.empty : t.saved.empty;

  return (
    <main className="relative isolate flex flex-1 flex-col">
      <EventsPanel
        current={tab}
        when={when}
        locale={locale}
        t={t}
        title={titleOf(t, tab, when)}
        action={eventsTab(locale, tab, when)}
        filter={filter}
      >
        {items === null ? (
          <Notice text={t.auth.unavailable} tone="alert" />
        ) : (
          <EventCards items={items} when={when} now={now} locale={locale} text={eventCardText(t)} words={searchWords(filter.q)} empty={empty} />
        )}
      </EventsPanel>
    </main>
  );
}
