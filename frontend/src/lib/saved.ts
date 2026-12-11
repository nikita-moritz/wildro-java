import "server-only";

import { z } from "zod";

import { eventCardSchema, type EventCard } from "@/lib/events-api";
import type { Locale } from "@/lib/locales";
import { callEventService } from "@/lib/own-events";

/**
 * The events a signed-in person saved (owner's call, 2026-12-11). Kept by the
 * event service under the person's elvix id; every call carries their JWT.
 */
export async function listSaved(jwt: string, locale: Locale): Promise<EventCard[] | null> {
  const response = await callEventService("GET", `/v1/own/saved?locale=${locale}`, jwt);
  const parsed = z.array(eventCardSchema).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

export async function savedSlugs(jwt: string): Promise<string[] | null> {
  const response = await callEventService("GET", "/v1/own/saved/slugs", jwt);
  const parsed = z.array(z.string()).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}
