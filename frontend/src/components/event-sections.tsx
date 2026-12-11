import { EventListItem, type EventCardText, type EventState } from "@/components/event-list-item";
import type { EventCard } from "@/lib/events-api";
import { FEED_LIST_CLASS } from "@/lib/feed-view";
import type { Locale } from "@/lib/locales";

/** One card of a personal list, with its state when it is one's own and not simply published. */
export interface ListedEvent {
  event: EventCard;
  state?: EventState;
}

/** Over when its end, or its start for an event without one, lies behind `now`. */
export function isOver(event: EventCard, now: number): boolean {
  return Date.parse(event.endsAt ?? event.startsAt) < now;
}

/**
 * A personal tab's events in the order of every tab (owner's call, 2026-12-11):
 * what is ahead, soonest first, as in the feed; below it, folded, what is over,
 * the most recent first as in the archive, its pictures in black and white. Each
 * list is the feed's list, so list or tiles applies here too (data-feed).
 */
export function EventSections({
  items,
  now,
  locale,
  text,
  words,
  pastLabel,
  empty,
}: {
  /** Soonest first, as the service answers. */
  items: ListedEvent[];
  now: number;
  locale: Locale;
  text: EventCardText;
  words: string[];
  pastLabel: string;
  empty: string;
}) {
  if (items.length === 0) {
    return <p className="py-16 text-center text-sm text-muted-foreground">{empty}</p>;
  }
  const ahead = items.filter((item) => !isOver(item.event, now));
  const past = items.filter((item) => isOver(item.event, now)).reverse();

  return (
    <>
      {ahead.length > 0 && <Cards items={ahead} locale={locale} text={text} words={words} />}
      {past.length > 0 && (
        <details className="flex flex-col gap-3" open={ahead.length === 0}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
            {pastLabel} ({past.length})
          </summary>
          <Cards items={past} locale={locale} text={text} words={words} past />
        </details>
      )}
    </>
  );
}

function Cards({
  items,
  locale,
  text,
  words,
  past = false,
}: {
  items: ListedEvent[];
  locale: Locale;
  text: EventCardText;
  words: string[];
  past?: boolean;
}) {
  return (
    <ul data-feed className={FEED_LIST_CLASS}>
      {items.map(({ event, state }, index) => (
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
