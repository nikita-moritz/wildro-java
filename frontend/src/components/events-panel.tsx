import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { EventsNav, WhenSwitch } from "@/components/events-nav";
import { FeedQuickFilters } from "@/components/feed-quick-filters";
import { FeedViewToggle } from "@/components/feed-view-toggle";
import { FiltersPanel } from "@/components/filters-panel";
import { LegalIsland, PANEL_LEGAL_ISLAND } from "@/components/legal-island";
import { SearchBox } from "@/components/search-box";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/dictionaries";
import { filterToParams, type FeedFilter } from "@/lib/feed-filter";
import { activeFilterCount, filtersText, quickFilterText } from "@/lib/filters-text";
import type { Locale } from "@/lib/locales";
import { routes, type EventsTab, type EventsWhen } from "@/lib/routes";

/**
 * Straight to the editor; a guest signs in first and comes back to it. A round
 * green + (owner's call, 2026-12-11), its name showing beside it on hover or
 * keyboard focus. Not prefetched: the page behind it reads the session.
 */
function NewEventButton({ locale, label }: { locale: Locale; label: string }) {
  return (
    <Button asChild className="group/new relative h-10 w-10 shrink-0 rounded-full p-0 pointer-coarse:h-11 pointer-coarse:w-11">
      <Link href={routes.newEvent(locale)} prefetch={false} aria-label={label}>
        <Plus className="h-5 w-5" aria-hidden />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-full mr-2 -translate-y-1/2 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background opacity-0 shadow-md transition-opacity group-hover/new:opacity-100 group-focus-visible/new:opacity-100"
        >
          {label}
        </span>
      </Link>
    </Button>
  );
}

/**
 * The frame of the four event tabs, all, mine, saved and the archive (owner's
 * call, 2026-12-11: one look, the same search, filters, quick chips and view
 * switch on each, and list or tiles kept from one to the next, lib/feed-view.ts).
 * On a phone the column of the page, its band sticking under the header. From
 * md up a panel over the map, the map showing round its edges (owner's call,
 * 2026-12-10), placed like the map's own list island: the band on top, and below
 * it only the content scrolls, set in from the rounded corners, so the scrollbar
 * runs beside the events alone. Tiles use the whole width (owner's call, 2026-11-03).
 *
 * `action` is the tab's own address: searching and filtering stay on the tab.
 * `scroller` wraps the scrolling part, for the feed's view transition.
 */
export function EventsPanel({
  current,
  when,
  locale,
  t,
  title,
  action,
  filter,
  scroller = (node) => node,
  children,
}: {
  current: EventsTab;
  when: EventsWhen;
  locale: Locale;
  t: Dictionary;
  title: string;
  action: string;
  filter: FeedFilter;
  scroller?: (node: ReactNode) => ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      data-feed-panel
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-4 pt-4 pb-6 tiles-chosen:max-w-none md:fixed md:top-[4.5rem] md:bottom-14 md:left-[max(0.75rem,calc(50%-21rem))] md:right-[max(0.75rem,calc(50%-21rem))] md:z-10 md:mx-0 md:w-auto md:max-w-none md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:bg-card md:pt-0 md:pb-3 md:shadow-xl md:tiles-chosen:left-3 md:tiles-chosen:right-3"
    >
      {/* For search engines and screen readers only: the tabs say where one is (owner's call, 2026-11-23). */}
      <h1 className="sr-only">{title}</h1>

      {/*
        Stays under the header while the content scrolls (top-16 is the header's
        height), on a solid band that also covers the header's strip above it
        (before:), so the events pass out of sight beneath it instead of showing
        between the islands; they fade out at its lower edge (after:). Owner's
        call, 2026-11-03: with see-through gaps the search box got lost in them.
      */}
      <div className="sticky top-16 z-40 -mx-4 flex flex-wrap items-center gap-2 bg-background px-4 py-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-16 before:bg-background after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-linear-to-b after:from-background after:to-transparent md:relative md:top-0 md:mx-0 md:shrink-0 md:bg-card md:pt-4 md:pb-3 md:before:hidden md:after:from-card">
        <EventsNav
          current={current}
          when={when}
          locale={locale}
          t={t.eventsNav}
          end={<NewEventButton locale={locale} label={t.feed.create} />}
          className="basis-full pb-1"
        />
        {/*
          Over the full-width tiles the box keeps a readable width; view and filters go
          to the right edge. On a phone the box has a row of its own, or it is too narrow to type in.
        */}
        <div className="min-w-0 basis-full sm:basis-0 sm:flex-1 tiles-chosen:max-w-2xl">
          <SearchBox action={action} value={filter.q} others={filterToParams({ ...filter, q: null }).toString()} t={t.feed.search} />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <FeedViewToggle t={t.feed.view} />
          <FiltersPanel action={action} locale={locale} filter={filter} activeCount={activeFilterCount(filter)} t={filtersText(t)} />
        </div>
        {/* The same three quick chips as on the map (owner's call, 2026-12-10), and ahead or over at the right. */}
        <div className="flex basis-full flex-wrap items-center gap-2">
          <FeedQuickFilters action={action} filterQuery={filterToParams(filter).toString()} t={quickFilterText(t)} />
          <WhenSwitch current={current} when={when} locale={locale} query={filterToParams(filter)} t={t.eventsNav} className="ml-auto" />
        </div>
      </div>

      {scroller(
        <div data-feed-scroller className="flex flex-col gap-3 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-4">
          {/*
            No footer under the panel (owner's call, 2026-12-10): the imprint floats
            as on the map (§ 5 DDG). Before the content in the markup, so the Tab
            key reaches it: after a growing list it would be out of reach.
          */}
          <LegalIsland locale={locale} t={t} className={PANEL_LEGAL_ISLAND} />
          {children}
        </div>,
      )}
    </div>
  );
}
