import "server-only";

import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { z } from "zod";

import type { CommunityEditorExtras } from "@/components/community/community-editor";
import type { Dictionary } from "@/lib/dictionaries";
import { communityServiceUrl, eventServiceUrl, mapboxToken } from "@/lib/env";
import { eventCardSchema, TAGS } from "@/lib/events-api";
import { groupFilterToParams, type GroupFilter } from "@/lib/group-filter";
import { LOCALES, type Locale } from "@/lib/locales";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/vocabulary";

/**
 * The community service as this frontend sees it (SPEC.md §18.3). Public reads
 * are cached and tagged like events; everything personal is read per request
 * with the person's JWT and never cached.
 */

/** What the community editor needs beyond its own texts: the activities' names and the map picker. */
export function communityEditorExtras(t: Dictionary): CommunityEditorExtras {
  return { activity: t.activity, pickOnMap: t.own.pickOnMap, pickNoWebgl: t.own.pickNoWebgl, mapboxToken: mapboxToken() ?? null };
}

export const COMMUNITY_TAGS = {
  list: "communities:list",
  page: (slug: string) => `community:${slug}`,
} as const;

const roleSchema = z.enum(["OWNER", "ADMIN", "MEMBER"]);
export type Role = z.infer<typeof roleSchema>;

/** A group's activities: the events' vocabulary; a name this frontend does not know is dropped. */
const activitiesSchema = z
  .array(z.string())
  .default([])
  .transform((values) => values.filter((value): value is ActivityType => (ACTIVITY_TYPES as readonly string[]).includes(value)));

const summarySchema = z.object({
  id: z.number().int(),
  slug: z.string(),
  name: z.string(),
  area: z.string(),
  locale: z.enum(LOCALES),
  memberCount: z.number().int(),
  logoUrl: z.string().nullish().transform((value) => value ?? null),
  /** Only tries the site out: shown with a "Test" badge. */
  test: z.boolean().default(false),
  activityTypes: activitiesSchema,
  /** In one's own list only: the group's state and one's role in it. */
  status: z.enum(["ACTIVE", "CLOSED", "SUSPENDED"]).nullish().transform((value) => value ?? null),
  role: z.enum(["OWNER", "ADMIN", "MEMBER"]).nullish().transform((value) => value ?? null),
});

export type CommunitySummary = z.infer<typeof summarySchema>;

const listSchema = z.object({ items: z.array(summarySchema), page: z.number().int(), hasNext: z.boolean() });

export const communityPageSchema = z.object({
  id: z.number().int(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  area: z.string(),
  locale: z.enum(LOCALES),
  status: z.enum(["ACTIVE", "CLOSED"]),
  links: z.array(z.string()),
  memberCount: z.number().int(),
  createdAt: z.string(),
  closedAt: z.string().nullable(),
  logoUrl: z.string().nullish().transform((value) => value ?? null),
  test: z.boolean().default(false),
  activityTypes: activitiesSchema,
  latitude: z.number().nullish().transform((value) => value ?? null),
  longitude: z.number().nullish().transform((value) => value ?? null),
});

export type CommunityPage = z.infer<typeof communityPageSchema>;

export const standingSchema = z.object({
  id: z.number().int(),
  slug: z.string(),
  name: z.string(),
  status: z.string(),
  role: roleSchema.nullable(),
});

export type Standing = z.infer<typeof standingSchema>;

export const memberSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  role: roleSchema,
  joinedAt: z.string(),
});

export type Member = z.infer<typeof memberSchema>;

function service(path: string): URL {
  const base = communityServiceUrl();
  if (!base) {
    throw new Error("COMMUNITY_SERVICE_URL is not set");
  }
  return new URL(path, base);
}

/** The filter as the community service reads it: the same names, the role only for one's own list. */
function serviceParams(filter: GroupFilter): URLSearchParams {
  const search = groupFilterToParams(filter);
  search.set("sort", filter.sort);
  return search;
}

/** One page of the open groups, by the list's filters (lib/group-filter.ts). */
export async function listCommunities(page: number, filter: GroupFilter): Promise<z.infer<typeof listSchema>> {
  "use cache";
  cacheTag(COMMUNITY_TAGS.list);
  cacheLife("hours");
  const search = serviceParams({ ...filter, role: null });
  search.set("page", String(page - 1));
  const response = await fetch(service(`/v1/communities?${search}`));
  if (!response.ok) {
    throw new Error(`community service answered ${response.status} for the list`);
  }
  return listSchema.parse(await response.json());
}

/** One community, or null when there is none to show (unknown, or taken down). */
export async function getCommunity(slug: string): Promise<CommunityPage | null> {
  "use cache";
  cacheTag(COMMUNITY_TAGS.page(slug));
  cacheLife("hours");
  const response = await fetch(service(`/v1/communities/${encodeURIComponent(slug)}`));
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`community service answered ${response.status} for ${slug}`);
  }
  return communityPageSchema.parse(await response.json());
}

/**
 * Whether a group's page may be linked: false once it is taken down. Built on
 * the cached page, so it follows the group's tag. A failure to ask keeps the
 * link: a page that might be missing beats a name that silently lost its link.
 */
export async function communityShown(slug: string): Promise<boolean> {
  return getCommunity(slug)
    .then((page) => page !== null)
    .catch(() => true);
}

/** The community's upcoming events, cached with the feed: a write that changes the feed changes these. */
export async function getCommunityEvents(communityId: number, locale: Locale) {
  "use cache";
  cacheTag(TAGS.feed);
  cacheLife("hours");
  const url = new URL(`/v1/events/community/${communityId}`, eventServiceUrl());
  url.searchParams.set("locale", locale);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`event service answered ${response.status} for community ${communityId}`);
  }
  return z.array(eventCardSchema).parse(await response.json());
}

export async function callCommunityService(
  method: "GET" | "POST" | "PUT",
  path: string,
  jwt: string | null,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<Response | null> {
  const base = communityServiceUrl();
  if (!base) {
    return null;
  }
  return fetch(new URL(path, base), {
    method,
    headers: {
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
}

export async function myCommunities(jwt: string): Promise<Standing[] | null> {
  const response = await callCommunityService("GET", "/v1/me/communities", jwt);
  const parsed = z.array(standingSchema).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

/** One's own groups as list rows, closed ones too, with one's role, by the list's filters. */
export async function myCommunityList(jwt: string, filter: GroupFilter): Promise<CommunitySummary[] | null> {
  const response = await callCommunityService("GET", `/v1/me/communities/list?${serviceParams(filter)}`, jwt);
  const parsed = z.array(summarySchema).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

export async function standingIn(jwt: string, slug: string): Promise<Standing | null> {
  const response = await callCommunityService("GET", `/v1/communities/${encodeURIComponent(slug)}/me`, jwt);
  const parsed = standingSchema.safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

export async function membersOf(jwt: string, slug: string): Promise<Member[] | null> {
  const response = await callCommunityService("GET", `/v1/communities/${encodeURIComponent(slug)}/members`, jwt);
  const parsed = z.array(memberSchema).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

export const moderatedSchema = z.object({
  slug: z.string(),
  name: z.string(),
  area: z.string(),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  suspensionReason: z.string().nullable(),
  memberCount: z.number().int(),
  createdAt: z.string(),
  logoUrl: z.string().nullish().transform((value) => value ?? null),
  // Filled for a superuser only: the people ownership can pass to.
  leaders: z.array(memberSchema),
  reports: z.array(
    z.object({
      id: z.number().int(),
      reason: z.enum(["SPAM", "MISLEADING", "DANGEROUS", "ILLEGAL", "PERSONAL_DATA", "OTHER"]),
      details: z.string(),
      createdAt: z.string(),
    }),
  ),
});

export type Moderated = z.infer<typeof moderatedSchema>;

/** Communities moderation can act on, suspended first; null when the service did not answer or refused. */
export async function moderatedCommunities(jwt: string, query: string): Promise<Moderated[] | null> {
  const response = await callCommunityService("GET", `/v1/moderation/communities?q=${encodeURIComponent(query)}`, jwt);
  const parsed = z.array(moderatedSchema).safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return parsed.success ? parsed.data : null;
}

/** A community changed: its page and the list drop their cached render; a close also changes the feed. */
export function communityChanged(slug: string, feedToo = false) {
  revalidateTag(COMMUNITY_TAGS.page(slug), { expire: 0 });
  revalidateTag(COMMUNITY_TAGS.list, { expire: 0 });
  if (feedToo) {
    revalidateTag(TAGS.feed, { expire: 0 });
  }
}

export function manages(role: Role | null | undefined): boolean {
  return role === "OWNER" || role === "ADMIN";
}
