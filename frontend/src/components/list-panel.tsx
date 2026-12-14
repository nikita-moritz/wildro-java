import { Plus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { LIST_TRANSITION } from "@/lib/list-transition";
import { tip, type TipKey } from "@/lib/tip";
import { cn } from "@/lib/utils";

/**
 * The frame of the events and the groups lists (owner's call, 2026-12-11: the
 * groups work like the events). On a phone the column of the page, its band
 * sticking under the header. From md up a panel over the map, the map showing
 * round its edges (owner's call, 2026-12-10), placed like the map's own list
 * island: the band on top, and below it only the content scrolls, set in from
 * the rounded corners, so the scrollbar runs beside the list alone. Tiles use
 * the whole width (owner's call, 2026-11-03).
 *
 * `scroller` wraps the scrolling part, for the feed's view transition.
 */
export function ListPanel({
  title,
  band,
  scroller = (node) => node,
  children,
}: {
  /** For search engines and screen readers only: the tabs say where one is (owner's call, 2026-11-23). */
  title: string;
  band: ReactNode;
  scroller?: (node: ReactNode) => ReactNode;
  children: ReactNode;
}) {
  return (
    // What the map's list island grows into, and what stays put between the lists (lib/list-transition.ts).
    <ViewTransition name={LIST_TRANSITION} share="list-grow" default="none">
    <div
      data-feed-panel
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-4 pt-4 pb-6 tiles-chosen:max-w-none md:fixed md:top-18 md:bottom-3 md:left-[max(0.75rem,calc(50%-21rem))] md:right-[max(0.75rem,calc(50%-21rem))] md:z-10 md:mx-0 md:w-auto md:max-w-none md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:bg-card md:pt-0 md:pb-3 md:shadow-xl md:tiles-chosen:left-3 md:tiles-chosen:right-3 lg:inset-x-0 lg:mx-auto lg:w-2xl lg:min-w-min lg:tiles-chosen:inset-x-3 lg:tiles-chosen:w-auto"
    >
      <h1 className="sr-only">{title}</h1>

      {/*
        Stays under the header while the content scrolls (top-16 is the header's
        height), on a solid band that also covers the header's strip above it
        (before:), so the list passes out of sight beneath it instead of showing
        between the islands; it fades out at its lower edge (after:). Owner's
        call, 2026-11-03: with see-through gaps the search box got lost in them.
      */}
      <div className="sticky top-16 z-40 -mx-4 flex flex-wrap items-center gap-2 bg-background px-4 py-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-16 before:bg-background after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-linear-to-b after:from-background after:to-transparent md:relative md:top-0 md:mx-0 md:shrink-0 md:bg-card md:pt-4 md:pb-3 md:before:hidden md:after:from-card">
        {band}
      </div>

      {scroller(
        <div data-feed-scroller className="flex flex-col gap-3 lg:contain-inline-size md:min-h-0 md:flex-1 md:overflow-y-auto md:px-4">
          {children}
        </div>,
      )}
    </div>
    </ViewTransition>
  );
}

/**
 * The rows under the tabs, the same for events and groups: search with the view
 * and filters at the right; below, the quick chips with the switches at the right.
 * Over the full-width tiles the box keeps a readable width. On a phone the box
 * has a row of its own, or it is too narrow to type in.
 *
 * From lg up the chips and the switches stay on one row and the panel widens
 * to hold it (owner's call, 2026-12-14): its width is the larger of 42rem and
 * that row, whatever the language. The list itself never widens the panel
 * (contain-inline-size on the scroller).
 */
export function ListToolbar({
  search,
  view,
  filters,
  chips,
  switches,
}: {
  search: ReactNode;
  view: ReactNode;
  filters?: ReactNode;
  chips: ReactNode;
  switches: ReactNode;
}) {
  return (
    <>
      <div className="min-w-0 basis-full sm:basis-0 sm:flex-1 tiles-chosen:max-w-2xl">{search}</div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {view}
        {filters}
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2 lg:flex-nowrap lg:*:flex-nowrap">
        {chips}
        <div className="ml-auto flex flex-wrap items-center gap-2">{switches}</div>
      </div>
    </>
  );
}

export interface PillTab {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Reads the session: not prefetched. */
  personal: boolean;
  tip: TipKey;
}

/** The pill tabs of a list, the current one filled, with something at the right end of the row. */
export function PillTabs({
  tabs,
  current,
  label,
  end,
  className,
}: {
  tabs: PillTab[];
  current: string;
  label: string;
  end?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex basis-full items-start gap-3 pb-1", className)}>
      <nav aria-label={label} className="flex flex-wrap gap-1.5">
        {tabs.map(({ key, href, label, icon: Icon, personal, tip: tipKey }) => (
          <Link
            key={key}
            href={href}
            prefetch={personal ? false : undefined}
            data-press
            {...tip(tipKey)}
            aria-current={key === current ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors pointer-coarse:h-11",
              key === current
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      {end && <div className="ml-auto shrink-0">{end}</div>}
    </div>
  );
}

/** A segmented switch: one pill, the chosen part filled. Each part is a link, so the choice is in the address. */
export function Segmented({
  items,
  current,
  label,
  personal = false,
  className,
}: {
  items: { key: string; href: string; label: string; tip: TipKey }[];
  current: string;
  label: string;
  personal?: boolean;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("flex shrink-0 rounded-full border bg-muted/60 p-0.5", className)}>
      {items.map(({ key, href, label, tip: tipKey }) => (
        <Link
          key={key}
          href={href}
          prefetch={personal ? false : undefined}
          data-press
          {...tip(tipKey)}
          aria-current={key === current ? "page" : undefined}
          className={cn(
            "flex h-9 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors pointer-coarse:h-10",
            key === current ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * A round green + (owner's call, 2026-12-11) for a new event or group, its name
 * showing beside it on hover or keyboard focus. Not prefetched: the editor
 * behind it reads the session; a guest signs in first and comes back to it.
 */
export function AddButton({ href, label, tip: tipKey }: { href: string; label: string; tip: TipKey }) {
  return (
    <Button asChild className="h-10 w-10 shrink-0 rounded-full p-0 pointer-coarse:h-11 pointer-coarse:w-11">
      {/* The hint on hover comes from PressFeedback, like every button's. */}
      <Link href={href} prefetch={false} aria-label={label} {...tip(tipKey)}>
        <Plus className="h-5 w-5" aria-hidden />
      </Link>
    </Button>
  );
}
