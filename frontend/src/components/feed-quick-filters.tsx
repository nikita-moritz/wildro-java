"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { DEFAULT_RADIUS_KM, QuickFilters, type QuickFilterText } from "@/components/quick-filters";
import { roundCoordinate } from "@/lib/feed-filter";
import { FEED_UPDATE } from "@/lib/list-transition";

/** The wheel turns step by step; the list reloads once it rests this long. */
const SETTLE_MS = 400;

/**
 * The quick chips over the events list. Here the radius is the "near me"
 * filter in the address, the same one the full panel sets: the chip finds the
 * visitor and sets it, the wheel changes its radius.
 */
export function FeedQuickFilters({
  action,
  filterQuery,
  t,
  dates = true,
  className,
}: {
  action: string;
  filterQuery: string;
  t: QuickFilterText;
  /** Off for the groups, which have no dates. */
  dates?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const params = new URLSearchParams(filterQuery);
  const set = params.get("radiusKm");
  // While off, the wheel still keeps its radius for when "around me" goes on.
  const [kept, setKept] = useState(set ? Number(set) : DEFAULT_RADIUS_KM);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(settle.current), []);

  function go(change: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(filterQuery);
    change(next);
    const query = next.toString();
    router.replace(query ? `${action}?${query}` : action, { scroll: false, transitionTypes: [FEED_UPDATE] });
  }

  return (
    <QuickFilters
      action={action}
      filterQuery={filterQuery}
      t={t}
      dates={dates}
      className={className}
      radius={{
        value: set ? Number(set) : kept,
        active: set !== null,
        onRadius: (km) => {
          setKept(km);
          if (set !== null) {
            clearTimeout(settle.current);
            settle.current = setTimeout(() => go((next) => next.set("radiusKm", String(km))), SETTLE_MS);
          }
        },
        onAround: (lat, lon, km) =>
          go((next) => {
            next.set("lat", String(roundCoordinate(lat)));
            next.set("lon", String(roundCoordinate(lon)));
            next.set("radiusKm", String(km));
          }),
        onBack: () =>
          go((next) => {
            next.delete("lat");
            next.delete("lon");
            next.delete("radiusKm");
          }),
      }}
    />
  );
}
