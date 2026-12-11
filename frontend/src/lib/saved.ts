import "server-only";

import { z } from "zod";

import { eventCardSchema, type EventCard } from "@/lib/events-api";
import { filterToParams, type FeedFilter } from "@/lib/feed-filter";
import type { Locale } from "@/lib/locales";
import { callEventService } from "@/lib/own-events";

/** One's own event as the "mine" tab lists it: the card and the event's state. */
const myEventSchema = z.object({
  card: eventCardSchema,
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED", "SUSPENDED"]),
});
export type MyEvent = z.infer<typeof myEventSchema>;

/**
 * One's own events and the public ones of one's groups (owner's call,
 * 2026-12-11), soonest first, with the feed's filters. The groups are the ids
 * of the person's active memberships, which the service cannot read itself.
 */
export async function listMyEvents(jwt: string, locale: Locale, groups: number[], filter: FeedFilter): Promise<MyEvent[] | null> {
  const query = filterToParams(filter);
  query.set("locale", locale);
  groups.forEach((id) => query.append("group", String(id)));
  const response = await callEventService("GET", `/v1/own/mine?${query}`, jwt);
  const parsed = z.array(myEventSchema).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

/**
 * The events a signed-in person saved (owner's call, 2026-12-11). Kept by the
 * event service under the person's elvix id; every call carries their JWT.
 */
export async function listSaved(jwt: string, locale: Locale, filter: FeedFilter): Promise<EventCard[] | null> {
  const query = filterToParams(filter);
  query.set("locale", locale);
  const response = await callEventService("GET", `/v1/own/saved?${query}`, jwt);
  const parsed = z.array(eventCardSchema).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

export async function savedSlugs(jwt: string): Promise<string[] | null> {
  const response = await callEventService("GET", "/v1/own/saved/slugs", jwt);
  const parsed = z.array(z.string()).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}
