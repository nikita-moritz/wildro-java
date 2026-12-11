import { EventListItem, type EventCardText, type EventState } from "@/components/event-list-item";
import type { EventCard } from "@/lib/events-api";
import { FEED_LIST_CLASS } from "@/lib/feed-view";
import type { Locale } from "@/lib/locales";
import type { EventsWhen } from "@/lib/routes";

/** One card of a personal list, with its state when it is one's own and not simply published. */
export interface ListedEvent {
  event: EventCard;
  state?: EventState;
}

/** Over when its end, or its start for an event without one, lies behind `now`. */
function isOver(event: EventCard, now: number): boolean {
  return Date.parse(event.endsAt ?? event.startsAt) < now;
}

/**
 * A personal tab's events, ahead or over, in the order of every tab (owner's
 * call, 2026-12-11): what is ahead soonest first, as in the feed; what is over
 * the most recent first, as in the archive, its pictures in black and white.
 * The feed's list, so list or tiles applies here too (data-feed).
 */
export function EventCards({
  items,
  when,
  now,
  locale,
  text,
  words,
  empty,
}: {
  /** Ahead and over together, soonest first, as the service answers. */
  items: ListedEvent[];
  when: EventsWhen;
  now: number;
  locale: Locale;
  text: EventCardText;
  words: string[];
  empty: string;
}) {
  const past = when === "past";
  const shown = past ? items.filter((item) => isOver(item.event, now)).reverse() : items.filter((item) => !isOver(item.event, now));
  if (shown.length === 0) {
    return <p className="py-16 text-center text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul data-feed className={FEED_LIST_CLASS}>
      {shown.map(({ event, state }, index) => (
        <EventListItem
          key={event.slug}
          event={event}
          locale={locale}
          text={text}
          index={index}
          words={words}
          past={past}
          state={state}
        />
      ))}
    </ul>
  );
}
