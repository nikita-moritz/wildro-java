import type { ReactNode } from "react";

import { EventsNav, WhenSwitch } from "@/components/events-nav";
import { FeedQuickFilters } from "@/components/feed-quick-filters";
import { FeedViewToggle } from "@/components/feed-view-toggle";
import { FiltersPanel } from "@/components/filters-panel";
import { AddButton, ListPanel, ListToolbar } from "@/components/list-panel";
import { SearchBox } from "@/components/search-box";
import type { Dictionary } from "@/lib/dictionaries";
import { filterToParams, type FeedFilter } from "@/lib/feed-filter";
import { activeFilterCount, filtersText, quickFilterText } from "@/lib/filters-text";
import type { Locale } from "@/lib/locales";
import { routes, type EventsTab, type EventsWhen } from "@/lib/routes";

/**
 * The events' tabs in their panel (owner's call, 2026-12-11): one look, the same
 * search, filters, quick chips and view switch on each, and list or tiles kept
 * from one to the next (lib/feed-view.ts).
 *
 * `action` is the tab's own address: searching and filtering stay on the tab.
 */
export function EventsPanel({
  current,
  when,
  locale,
  t,
  title,
  action,
  filter,
  scroller,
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
  const query = filterToParams(filter);
  return (
    <ListPanel
      locale={locale}
      t={t}
      title={title}
      scroller={scroller}
      band={
        <>
          <EventsNav
            current={current}
            when={when}
            locale={locale}
            t={t.eventsNav}
            end={<AddButton href={routes.newEvent(locale)} label={t.feed.create} tip="eventsCreate" />}
          />
          <ListToolbar
            search={<SearchBox action={action} value={filter.q} others={filterToParams({ ...filter, q: null }).toString()} t={t.feed.search} />}
            view={<FeedViewToggle t={t.feed.view} />}
            filters={<FiltersPanel action={action} locale={locale} filter={filter} activeCount={activeFilterCount(filter)} t={filtersText(t)} />}
            chips={<FeedQuickFilters action={action} filterQuery={query.toString()} t={quickFilterText(t)} />}
            switches={<WhenSwitch current={current} when={when} locale={locale} query={query} t={t.eventsNav} />}
          />
        </>
      }
    >
      {children}
    </ListPanel>
  );
}
