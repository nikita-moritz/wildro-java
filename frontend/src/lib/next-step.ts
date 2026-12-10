import type { EventPage } from "@/lib/events-api";

type EventLink = EventPage["eventLinks"][number];

/** What a visitor who wants to come does next. */
export type NextStep =
  | { kind: "source" | "event-link" | "community-link"; link: EventLink }
  | { kind: "group"; slug: string };

/**
 * Signing up at the source; else the event's own chat or page, else the
 * organiser's, else the group's page here. Null when the event names none.
 */
export function nextStep(event: EventPage, groupLinked: boolean): NextStep | null {
  if (event.sourceUrl) {
    return { kind: "source", link: { network: "OTHER", url: event.sourceUrl } };
  }
  if (event.eventLinks[0]) {
    return { kind: "event-link", link: event.eventLinks[0] };
  }
  if (event.communityLinks[0]) {
    return { kind: "community-link", link: event.communityLinks[0] };
  }
  return event.communitySlug && groupLinked ? { kind: "group", slug: event.communitySlug } : null;
}
