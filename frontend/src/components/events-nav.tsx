import { Bookmark, CalendarDays, UserRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/locales";
import { eventsTab, type EventsTab, type EventsWhen } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * The tabs over the events (owner's call, 2026-12-11): whose events, all, one's
 * own or the saved ones. Going to another tab keeps ahead or over (WhenSwitch).
 * The personal tabs are not prefetched: they read the session.
 */
export function EventsNav({
  current,
  when,
  locale,
  t,
  end,
  className,
}: {
  current: EventsTab;
  when: EventsWhen;
  locale: Locale;
  t: Dictionary["eventsNav"];
  /** At the right end of the row: the button for a new event (owner's call, 2026-12-11). */
  end?: ReactNode;
  className?: string;
}) {
  const tabs = [
    { key: "all", label: t.all, icon: CalendarDays, personal: false },
    { key: "mine", label: t.mine, icon: UserRound, personal: true },
    { key: "saved", label: t.saved, icon: Bookmark, personal: true },
  ] as const;

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <nav aria-label={t.label} className="flex flex-wrap gap-1.5">
        {tabs.map(({ key, label, icon: Icon, personal }) => (
          <Link
            key={key}
            href={eventsTab(locale, key, when)}
            prefetch={personal ? false : undefined}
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

/**
 * Ahead or over, for whichever tab is open (owner's call, 2026-12-11): "all"
 * and "over" is the archive. A segmented switch, the chosen half filled;
 * switching keeps the filters.
 */
export function WhenSwitch({
  current,
  when,
  locale,
  query,
  t,
  className,
}: {
  current: EventsTab;
  when: EventsWhen;
  locale: Locale;
  query: URLSearchParams;
  t: Dictionary["eventsNav"];
  className?: string;
}) {
  const times = [
    { key: "upcoming", label: t.upcoming },
    { key: "past", label: t.past },
  ] as const;

  return (
    <nav aria-label={t.when} className={cn("flex shrink-0 rounded-full border bg-muted/60 p-0.5", className)}>
      {times.map(({ key, label }) => (
        <Link
          key={key}
          href={eventsTab(locale, current, key, query)}
          prefetch={current === "all" ? undefined : false}
          aria-current={key === when ? "page" : undefined}
          className={cn(
            "flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors pointer-coarse:h-10",
            key === when ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
