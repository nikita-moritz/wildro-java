import { X } from "lucide-react";
import Link from "next/link";

import type { Dictionary } from "@/lib/dictionaries";
import { filterToParams, type FeedFilter } from "@/lib/feed-filter";
import { filterChips } from "@/lib/filter-chips";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";

const CHIP =
  "flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none lg:min-h-9";

/**
 * The filters in force above the list, each taken back with one press, and a
 * reset for all. Plain links, so they work without JavaScript too.
 */
export function FilterChips({ filter, t, locale }: { filter: FeedFilter; t: Dictionary; locale: Locale }) {
  const chips = filterChips(filter, t, locale);
  if (chips.length === 0) {
    return null;
  }
  return (
    <ul aria-label={t.filters.active} className="flex flex-wrap items-center gap-2">
      {chips.map(({ key, label, without }) => (
        <li key={key}>
          <Link
            href={routes.feed(locale, 1, filterToParams(without))}
            prefetch={false}
            scroll={false}
            className={`${CHIP} border-primary/40 bg-primary/10 text-foreground hover:bg-primary/20`}
          >
            {label}
            <X className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">{t.filters.remove}</span>
          </Link>
        </li>
      ))}
      <li>
        <Link href={routes.feed(locale)} prefetch={false} scroll={false} className={`${CHIP} border-transparent text-primary underline underline-offset-2`}>
          {t.filters.resetAll}
        </Link>
      </li>
    </ul>
  );
}
