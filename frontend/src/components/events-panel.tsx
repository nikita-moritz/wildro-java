import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { EventsNav, type EventsTab } from "@/components/events-nav";
import { LegalIsland, PANEL_LEGAL_ISLAND } from "@/components/legal-island";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Straight to the editor; a guest signs in first and comes back to it.
 * Not prefetched: the page behind it reads the session. Only the + on a phone.
 */
export function NewEventButton({ locale, label }: { locale: Locale; label: string }) {
  return (
    <Button asChild className="h-11 w-11 gap-1.5 rounded-full px-0 sm:w-auto sm:px-4 lg:h-10">
      <Link href={routes.newEvent(locale)} prefetch={false} aria-label={label}>
        <Plus className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">{label}</span>
      </Link>
    </Button>
  );
}

/**
 * The frame of the four event tabs, all, mine, saved and the archive (owner's
 * call, 2026-12-11: one look for all of them). On a phone the column of the
 * page, its band sticking under the header. From md up a panel over the map,
 * the map showing round its edges (owner's call, 2026-12-10), placed like the
 * map's own list island: the band on top, and below it only the content
 * scrolls, set in from the rounded corners, so the scrollbar runs beside the
 * events alone.
 *
 * `tiles`: the feed alone offers tiles, which use the whole width (owner's
 * call, 2026-11-03); the other tabs keep the list's column.
 * `scroller` wraps the scrolling part, for the feed's view transition.
 */
export function EventsPanel({
  current,
  locale,
  t,
  title,
  band,
  tiles = false,
  scroller = (node) => node,
  children,
}: {
  current: EventsTab;
  locale: Locale;
  t: Dictionary;
  title: string;
  band?: ReactNode;
  tiles?: boolean;
  scroller?: (node: ReactNode) => ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      data-feed-panel={tiles ? "" : undefined}
      className={cn(
        "mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-4 pt-4 pb-6 md:fixed md:top-[4.5rem] md:bottom-14 md:left-[max(0.75rem,calc(50%-21rem))] md:right-[max(0.75rem,calc(50%-21rem))] md:z-10 md:mx-0 md:w-auto md:max-w-none md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:bg-card md:pt-0 md:pb-3 md:shadow-xl",
        tiles && "tiles-chosen:max-w-none md:tiles-chosen:left-3 md:tiles-chosen:right-3",
      )}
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
        <EventsNav current={current} locale={locale} t={t.eventsNav} className={cn("basis-full", band && "pb-1")} />
        {band}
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
