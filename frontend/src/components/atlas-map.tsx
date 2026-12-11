"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";

import { EventMapLoader } from "@/components/event-map-loader";
import type { MapText } from "@/components/event-map";
import { FiltersPanel, type FiltersText } from "@/components/filters-panel";
import { LegalIsland } from "@/components/legal-island";
import { MapConsent, type MapConsentText } from "@/components/map-consent";
import type { Dictionary } from "@/lib/dictionaries";
import { filterToParams, parseFilter } from "@/lib/feed-filter";
import { activeFilterCount } from "@/lib/filters-text";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";

/** From this width the events list is a panel over the map ((atlas)/events/page.tsx). */
const WIDE = "(min-width: 768px)";

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The one map behind both the map page and the events list (owner's call,
 * 2026-12-10). It lives in their shared layout, so going between the two keeps
 * the same map, where it was, instead of starting it again. On the map page it
 * carries the list island and the filters; behind the events list it is only
 * the map, and only on a wide screen, where the list is a panel over it. A
 * phone on the events list starts no map at all.
 *
 * The filters come from the address here rather than from the page, since a
 * layout is not given the search parameters.
 */
export function AtlasMap({
  locale,
  accessToken,
  t,
  consent,
  filtersText,
  legal,
  unavailable,
}: {
  locale: Locale;
  accessToken: string | undefined;
  t: MapText;
  consent: MapConsentText;
  filtersText: FiltersText;
  legal: Pick<Dictionary, "footer">;
  unavailable: string;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const onMap = pathname === routes.map(locale);
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );

  if (!onMap && !wide) {
    return null;
  }

  const parsed = parseFilter(Object.fromEntries([...search.keys()].map((key) => [key, search.getAll(key)])));
  // "Near me" is the list's alone: the map is already about where. Behind the list it moves the map instead.
  const filter = { ...parsed, near: null };

  return (
    // Under the header, whose islands float over the map, as on the map page before.
    <div className="fixed inset-0 z-0 flex flex-col overflow-hidden">
      <div className="relative min-h-0 flex-1">
        {accessToken ? (
          // Behind the list nobody is asked: the question belongs to the map page.
          <MapConsent privacyHref={routes.privacy(locale)} t={consent} quiet={!onMap}>
            <EventMapLoader
              locale={locale}
              filterQuery={filterToParams(filter).toString()}
              eventHref={routes.event(locale, "{slug}")}
              feedHref={routes.feed(locale)}
              accessToken={accessToken}
              showList={onMap}
              focus={onMap ? undefined : parsed.near}
              filters={
                <FiltersPanel
                  action={routes.map(locale)}
                  locale={locale}
                  filter={filter}
                  activeCount={activeFilterCount(filter)}
                  t={filtersText}
                  allowNearMe={false}
                  inline
                />
              }
              t={t}
            />
          </MapConsent>
        ) : (
          onMap && <p className="p-6 text-sm text-muted-foreground">{unavailable}</p>
        )}
      </div>

      {/*
        No footer on the map, but the imprint stays one click away from every page (§ 5 DDG):
        under the list island on a wide screen, a line under the list on a phone.
        The events list has its own (its page).
      */}
      {onMap && (
        <LegalIsland
          locale={locale}
          t={legal}
          className="z-20 shrink-0 border-t bg-card px-5 py-2 md:legal-island md:absolute md:grid md:grid-cols-3 md:gap-1 md:bottom-3 md:left-3 md:w-96"
        />
      )}
    </div>
  );
}
