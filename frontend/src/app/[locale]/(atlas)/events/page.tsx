import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";

import { eventCardText } from "@/components/event-list-item";
import { EventsNav } from "@/components/events-nav";
import { FeedList } from "@/components/feed-list";
import { FeedPageLink } from "@/components/feed-pagination";
import { FeedViewToggle } from "@/components/feed-view-toggle";
import { FiltersPanel } from "@/components/filters-panel";
import { FeedQuickFilters } from "@/components/feed-quick-filters";
import { LegalIsland, PANEL_LEGAL_ISLAND } from "@/components/legal-island";
import { SearchBox } from "@/components/search-box";
import { Button } from "@/components/ui/button";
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
    <>
      <main className="relative isolate flex-1">
        {/*
          From md up the list is a panel over the map, the map showing round its
          edges (owner's call, 2026-12-10), placed like the map's own list island:
          it scrolls inside, under the header, above the legal island. As wide as
          the list's column, or the whole width for tiles; switching view unfolds
          it from one to the other (lib/feed-view.ts, switchFeedView).
        */}
        {/* What the map's list island grows into (lib/list-transition.ts). */}
        <ViewTransition name={LIST_TRANSITION} share="list-grow" default="none">
        {/*
          On a phone the column of the page, the band sticking under the header.
          From md up a panel: the band on top, and below it only the events
          scroll, set in from the rounded corners as in the map's island, so the
          scrollbar runs beside the events alone (owner's call, 2026-12-10).
          Tiles use the whole width (owner's call, 2026-11-03); the list keeps its column.
        */}
        <div
          data-feed-panel
          className="mx-auto flex max-w-2xl flex-col gap-3 px-4 pt-4 pb-6 tiles-chosen:max-w-none md:fixed md:top-[4.5rem] md:bottom-14 md:left-[max(0.75rem,calc(50%-21rem))] md:right-[max(0.75rem,calc(50%-21rem))] md:z-10 md:mx-0 md:max-w-none md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:bg-card md:pt-0 md:pb-3 md:shadow-xl md:tiles-chosen:left-3 md:tiles-chosen:right-3">
          {/* For search engines and screen readers only: the page shows the list straight away (owner's call, 2026-11-23). */}
          <h1 className="sr-only">{t.feed.title}</h1>

          {/*
            Stays under the header while the list scrolls (top-16 is the header's
            height), on a solid band that also covers the header's strip above it
            (before:), so the events pass out of sight beneath it instead of showing
            between the islands; they fade out at its lower edge (after:). Owner's
            call, 2026-11-03: with see-through gaps the search box got lost in them.
          */}
          <div className="sticky top-16 z-40 -mx-4 flex flex-wrap items-center gap-2 bg-background px-4 py-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-16 before:bg-background after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-linear-to-b after:from-background after:to-transparent md:relative md:top-0 md:mx-0 md:shrink-0 md:bg-card md:pt-4 md:pb-3 md:before:hidden md:after:from-card">
            {/* All, mine, saved, past (owner's call, 2026-12-11), a row of their own above the search. */}
            <EventsNav current="all" locale={locale} t={t.eventsNav} className="basis-full pb-1" />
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
              {/* Straight to the editor; a guest signs in first and comes back to it.
                  Not prefetched: the page behind it reads the session. Only the + on a phone. */}
              <Button asChild className="h-11 w-11 gap-1.5 rounded-full px-0 sm:w-auto sm:px-4 lg:h-10">
                <Link href={routes.newEvent(locale)} prefetch={false} aria-label={t.feed.create}>
                  <Plus className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">{t.feed.create}</span>
                </Link>
              </Button>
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
          </div>

          {/* Applying a filter, the moving cards stay inside this box (globals.css, feed-update). */}
          <ViewTransition name={FEED_SCROLLER} default="none" update={{ [FEED_UPDATE]: "feed-scroller", default: "none" }}>
          <div data-feed-scroller className="flex flex-col gap-3 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-4">
            {/*
              No footer under a list that keeps growing (owner's call, 2026-12-10): the
              imprint floats as on the map (§ 5 DDG). Before the list in the markup, so the Tab
              key reaches it: after it, a growing list would keep it out of reach.
            */}
            <LegalIsland locale={locale} t={t} className={PANEL_LEGAL_ISLAND} />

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
          </div>
          </ViewTransition>
        </div>
        </ViewTransition>
      </main>
    </>
  );
}
