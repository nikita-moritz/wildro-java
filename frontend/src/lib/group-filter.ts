import { filterToParams, parseFilter, EMPTY_FILTER, type FeedFilter } from "@/lib/feed-filter";

/**
 * The groups list's filters (owner's call, 2026-12-11), as the events list has
 * them: the text query, activities and "near me" read exactly as the feed reads
 * them, plus the order and, among one's own groups, the role. Query parameters,
 * closed to crawlers in robots.ts like the feed's.
 */
export const GROUP_SORTS = ["members", "new", "name"] as const;
export type GroupSort = (typeof GROUP_SORTS)[number];

export const GROUP_ROLES = ["lead", "member"] as const;
export type GroupRole = (typeof GROUP_ROLES)[number];

/** The parameters besides the feed's that the groups list adds. */
export const GROUP_PARAMS = ["sort", "role"] as const;

export interface GroupFilter {
  q: string | null;
  types: FeedFilter["types"];
  near: FeedFilter["near"];
  sort: GroupSort;
  role: GroupRole | null;
}

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string): string | null {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

export function parseGroupFilter(params: Params): GroupFilter {
  const feed = parseFilter(params);
  const sort = one(params, "sort");
  const role = one(params, "role");
  return {
    q: feed.q,
    types: feed.types,
    near: feed.near,
    sort: (GROUP_SORTS as readonly string[]).includes(sort ?? "") ? (sort as GroupSort) : "members",
    role: (GROUP_ROLES as readonly string[]).includes(role ?? "") ? (role as GroupRole) : null,
  };
}

/** The filter as query parameters; the default order and "any role" are left out, so the plain list has one address. */
export function groupFilterToParams(filter: GroupFilter): URLSearchParams {
  const params = filterToParams({ ...EMPTY_FILTER, q: filter.q, types: filter.types, near: filter.near });
  if (filter.sort !== "members") {
    params.set("sort", filter.sort);
  }
  if (filter.role) {
    params.set("role", filter.role);
  }
  return params;
}

export function isEmptyGroupFilter(filter: GroupFilter): boolean {
  return filter.q === null && filter.types.length === 0 && filter.near === null && filter.role === null;
}
