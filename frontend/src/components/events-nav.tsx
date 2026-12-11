import { Bookmark, CalendarDays, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { PillTabs, Segmented } from "@/components/list-panel";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/locales";
import { eventsTab, type EventsTab, type EventsWhen } from "@/lib/routes";

/**
 * The tabs over the events (owner's call, 2026-12-11): whose events, all, one's
 * own or the saved ones. Going to another tab keeps ahead or over (WhenSwitch).
 */
export function EventsNav({
  current,
  when,
  locale,
  t,
  end,
}: {
  current: EventsTab;
  when: EventsWhen;
  locale: Locale;
  t: Dictionary["eventsNav"];
  /** At the right end of the row: the button for a new event (owner's call, 2026-12-11). */
  end?: ReactNode;
}) {
  return (
    <PillTabs
      label={t.label}
      current={current}
      end={end}
      tabs={[
        { key: "all", href: eventsTab(locale, "all", when), label: t.all, icon: CalendarDays, personal: false, tip: "eventsAll" },
        { key: "mine", href: eventsTab(locale, "mine", when), label: t.mine, icon: UserRound, personal: true, tip: "eventsMine" },
        { key: "saved", href: eventsTab(locale, "saved", when), label: t.saved, icon: Bookmark, personal: true, tip: "eventsSaved" },
      ]}
    />
  );
}

/**
 * Ahead or over, for whichever tab is open (owner's call, 2026-12-11): "all"
 * and "over" is the archive. Switching keeps the filters.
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
  return (
    <Segmented
      label={t.when}
      current={when}
      personal={current !== "all"}
      className={className}
      items={[
        { key: "upcoming", href: eventsTab(locale, current, "upcoming", query), label: t.upcoming, tip: "eventsUpcoming" },
        { key: "past", href: eventsTab(locale, current, "past", query), label: t.past, tip: "eventsPast" },
      ]}
    />
  );
}
