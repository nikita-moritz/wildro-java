import type { Dictionary } from "@/lib/dictionaries";
import type { FeedFilter } from "@/lib/feed-filter";
import { formatNumber, formatShortDate } from "@/lib/format";
import type { Locale } from "@/lib/locales";

export interface FilterChip {
  key: string;
  label: string;
  /** The filter with this choice taken out. */
  without: FeedFilter;
}

/** One chip per choice in force, so each can be taken back on its own. */
export function filterChips(filter: FeedFilter, t: Dictionary, locale: Locale): FilterChip[] {
  const chips: FilterChip[] = [];
  const add = (key: string, label: string, change: Partial<FeedFilter>) => chips.push({ key, label, without: { ...filter, ...change } });
  // Noon, so the day is the same in every zone.
  const day = (date: string) => formatShortDate(`${date}T12:00:00Z`, locale);

  if (filter.q) add("q", filter.q, { q: null });
  // The groups are chosen together ("my groups only"), so they leave together.
  if (filter.communities.length > 0) add("community", t.filters.onlyMine, { communities: [] });
  for (const type of filter.types) {
    add(`type-${type}`, t.activity[type], { types: filter.types.filter((each) => each !== type) });
  }
  for (const difficulty of filter.difficulties) {
    add(`difficulty-${difficulty}`, t.difficulty[difficulty], { difficulties: filter.difficulties.filter((each) => each !== difficulty) });
  }
  if (filter.price) add("price", t.price[filter.price], { price: null });
  if (filter.from) add("from", t.filters.chipFrom.replace("{date}", day(filter.from)), { from: null });
  if (filter.to) add("to", t.filters.chipTo.replace("{date}", day(filter.to)), { to: null });
  if (filter.minKm !== null) add("minKm", t.filters.chipMinKm.replace("{km}", formatNumber(filter.minKm, locale)), { minKm: null });
  if (filter.maxKm !== null) add("maxKm", t.filters.chipMaxKm.replace("{km}", formatNumber(filter.maxKm, locale)), { maxKm: null });
  if (filter.near) add("near", `${t.filters.nearMe} · ${filter.near.radiusKm} km`, { near: null });
  return chips;
}
