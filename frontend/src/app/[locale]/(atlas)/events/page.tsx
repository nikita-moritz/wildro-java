import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";

import { eventCardText } from "@/components/event-list-item";
import { EventsPanel, NewEventButton } from "@/components/events-panel";
import { FeedList } from "@/components/feed-list";
import { FeedPageLink } from "@/components/feed-pagination";
import { FeedViewToggle } from "@/components/feed-view-toggle";
import { FiltersPanel } from "@/components/filters-panel";
import { FeedQuickFilters } from "@/components/feed-quick-filters";
import { SearchBox } from "@/components/search-box";
import { getDictionary } from "@/lib/dictionaries";
import { getFeed } from "@/lib/events-api";
import { filterToParams, isEmptyFilter, parseFilter } from "@/lib/feed-filter";
import { parseFeedPage } from "@/lib/feed-page";
import { activeFilterCount, filtersText, quickFilterText } from "@/lib/filters-text";
import { searchWords } from "@/lib/highlight";
import { FEED_SCROLLER, FEED_UPDATE, LIST_TRANSITION } from "@/lib/list-transition";
import { isLocale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { alternatesFor } from "@/lib/seo";

/**
 * The events list: search, view and filters in a bar that stays under the
 * header, then the list, which grows while scrolling (SPEC.md §0.3.2).
 * Blocking, like the event page: a page number that does not exist must answer
 * a real 404 before any byte is sent.
 *
 * A filtered list is never canonical. It names the unfiltered page of the same
 * number as canonical, and robots.ts keeps crawlers off filter parameters.
 */
export const instant = false;

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/events">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const page = parseFeedPage((await searchParams).page);
  if (page === null) {
    notFound();
  }
  const t = getDictionary(locale);
  return {
    title: page > 1 ? t.feed.pageTitle(page) : t.feed.metaTitle,
    description: t.feed.description,
    alternates: alternatesFor((each) => routes.feed(each, page), locale),
  };
}

export default async function FeedPage({ params, searchParams }: PageProps<"/[locale]/events">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const query = await searchParams;
  const page = parseFeedPage(query.page);
  if (page === null) {
    notFound();
  }
  const filter = parseFilter(query);
  const feed = await getFeed(locale, page, filter);
  // Page one may be empty and says so; any later page that is empty is past the end.
  if (page > 1 && feed.items.length === 0) {
    notFound();
  }
  const t = getDictionary(locale);
  const filterQuery = filterToParams(filter);

  return (
    <main className="relative isolate flex flex-1 flex-col">
      {/* What the map's list island grows into (lib/list-transition.ts). */}
      <ViewTransition name={LIST_TRANSITION} share="list-grow" default="none">
        <EventsPanel
          current="all"
          locale={locale}
          t={t}
          title={t.feed.title}
          tiles
          scroller={(node) => (
            // Applying a filter, the moving cards stay inside this box (globals.css, feed-update).
            <ViewTransition name={FEED_SCROLLER} default="none" update={{ [FEED_UPDATE]: "feed-scroller", default: "none" }}>
              {node}
            </ViewTransition>
          )}
          band={
            <>
              {/* Over the full-width tiles the box keeps a readable width; view and filters go to the right edge. */}
              <div className="min-w-0 flex-1 tiles-chosen:max-w-2xl">
                <SearchBox
                  action={routes.feed(locale)}
                  value={filter.q}
                  others={filterToParams({ ...filter, q: null }).toString()}
                  t={t.feed.search}
                />
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <NewEventButton locale={locale} label={t.feed.create} />
                <FeedViewToggle t={t.feed.view} />
                <FiltersPanel
                  action={routes.feed(locale)}
                  locale={locale}
                  filter={filter}
                  activeCount={activeFilterCount(filter)}
                  t={filtersText(t)}
                />
              </div>
              {/* The same three quick chips as on the map (owner's call, 2026-12-10), on a row of their own. */}
              <FeedQuickFilters
                action={routes.feed(locale)}
                filterQuery={filterQuery.toString()}
                t={quickFilterText(t)}
                className="basis-full"
              />
            </>
          }
        >
          {page > 1 && (
            <FeedPageLink href={routes.feed(locale, page - 1, filterQuery)} rel="prev" className="self-start">
              {t.feed.previous}
            </FeedPageLink>
          )}

          {feed.items.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              {isEmptyFilter(filter) ? t.feed.empty : t.feed.filteredEmpty}
            </p>
          ) : (
            <FeedList
              key={page}
              locale={locale}
              initialItems={feed.items}
              page={page}
              hasNext={feed.hasNext}
              query={filterQuery.toString()}
              words={searchWords(filter.q)}
              text={eventCardText(t)}
              t={{ next: t.feed.next, loading: t.feed.loading, loadFailed: t.feed.loadFailed, retry: t.feed.retry }}
            />
          )}
        </EventsPanel>
      </ViewTransition>
    </main>
  );
}
