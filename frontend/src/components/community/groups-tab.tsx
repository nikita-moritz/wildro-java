import { UserRound, UsersRound } from "lucide-react";

import { GroupListItem, type GroupCardText } from "@/components/community/group-list-item";
import { FeedPageLink } from "@/components/feed-pagination";
import { FeedQuickFilters } from "@/components/feed-quick-filters";
import { FeedViewToggle } from "@/components/feed-view-toggle";
import { AddButton, ListPanel, ListToolbar, PillTabs, Segmented } from "@/components/list-panel";
import { Notice } from "@/components/own/notice";
import { SearchBox } from "@/components/search-box";
import type { CommunitySummary } from "@/lib/communities";
import type { Dictionary } from "@/lib/dictionaries";
import { FEED_LIST_CLASS } from "@/lib/feed-view";
import { quickFilterText } from "@/lib/filters-text";
import { groupFilterToParams, isEmptyGroupFilter, type GroupFilter } from "@/lib/group-filter";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";

export type GroupsTabKey = "all" | "mine";

function tabHref(locale: Locale, tab: GroupsTabKey, query?: URLSearchParams): string {
  return tab === "all" ? routes.communities(locale, 1, query) : routes.myCommunities(locale, query);
}

export function groupCardText(t: Dictionary): GroupCardText {
  return {
    activity: t.activity,
    members: t.community.members,
    testBadge: t.testEntry.badge,
    testHint: t.testEntry.community,
    role: { OWNER: t.community.roleOWNER, ADMIN: t.community.roleADMIN, MEMBER: t.community.roleMEMBER },
    closed: t.groupsNav.closed,
  };
}

/**
 * The groups list, all or one's own (owner's call, 2026-12-11: like the events):
 * the same panel over the map, the same search, quick chips (activity and
 * radius; groups have no dates) and list or tiles, an order switch, and among
 * one's own whether one leads them or belongs.
 *
 * `groups` null: the service could not answer. `page` and `hasNext` for the
 * public list, which comes in pages.
 */
export function GroupsTab({
  tab,
  locale,
  t,
  filter,
  groups,
  page = 1,
  hasNext = false,
}: {
  tab: GroupsTabKey;
  locale: Locale;
  t: Dictionary;
  filter: GroupFilter;
  groups: CommunitySummary[] | null;
  page?: number;
  hasNext?: boolean;
}) {
  const n = t.groupsNav;
  const action = tabHref(locale, tab);
  const query = groupFilterToParams(filter);
  // The switches keep every other filter; each sets only its own.
  const withParam = (key: "sort" | "role", value: string | null) => {
    const next = new URLSearchParams(query);
    next.delete(key);
    if (value) {
      next.set(key, value);
    }
    return tabHref(locale, tab, next);
  };
  // The quick chips work on the address; sort and role ride along untouched.
  const others = new URLSearchParams(query);

  return (
    <main className="relative isolate flex flex-1 flex-col">
      <ListPanel
        locale={locale}
        t={t}
        title={tab === "all" ? t.community.listTitle : t.community.myTitle}
        band={
          <>
            <PillTabs
              label={n.label}
              current={tab}
              end={<AddButton href={routes.newCommunity(locale)} label={n.create} tip="groupsCreate" />}
              tabs={[
                { key: "all", href: tabHref(locale, "all"), label: n.all, icon: UsersRound, personal: false, tip: "groupsAll" },
                { key: "mine", href: tabHref(locale, "mine"), label: n.mine, icon: UserRound, personal: true, tip: "groupsMine" },
              ]}
            />
            <ListToolbar
              search={
                <SearchBox
                  action={action}
                  value={filter.q}
                  others={groupFilterToParams({ ...filter, q: null }).toString()}
                  t={t.community.search}
                />
              }
              view={<FeedViewToggle t={t.feed.view} />}
              chips={<FeedQuickFilters action={action} filterQuery={others.toString()} t={quickFilterText(t)} dates={false} />}
              switches={
                <>
                  {tab === "mine" && (
                    <Segmented
                      label={n.role}
                      current={filter.role ?? "all"}
                      personal
                      items={[
                        { key: "all", href: withParam("role", null), label: n.roleAll, tip: "groupsRoleAll" },
                        { key: "lead", href: withParam("role", "lead"), label: n.roleLead, tip: "groupsRoleLead" },
                        { key: "member", href: withParam("role", "member"), label: n.roleMember, tip: "groupsRoleMember" },
                      ]}
                    />
                  )}
                  <Segmented
                    label={n.sort}
                    current={filter.sort}
                    personal={tab === "mine"}
                    items={[
                      { key: "members", href: withParam("sort", null), label: n.sortMembers, tip: "groupsSortMembers" },
                      { key: "new", href: withParam("sort", "new"), label: n.sortNew, tip: "groupsSortNew" },
                      { key: "name", href: withParam("sort", "name"), label: n.sortName, tip: "groupsSortName" },
                    ]}
                  />
                </>
              }
            />
          </>
        }
      >
        {page > 1 && (
          <FeedPageLink href={routes.communities(locale, page - 1, query)} rel="prev" className="self-start">
            {t.feed.previous}
          </FeedPageLink>
        )}
        {groups === null ? (
          <Notice text={t.auth.unavailable} tone="alert" />
        ) : groups.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {!isEmptyGroupFilter(filter) ? t.community.searchEmpty : tab === "mine" ? t.community.myEmpty : t.community.listEmpty}
          </p>
        ) : (
          <ul data-feed className={FEED_LIST_CLASS}>
            {groups.map((group, index) => (
              <GroupListItem key={group.slug} group={group} locale={locale} text={groupCardText(t)} index={index} />
            ))}
          </ul>
        )}
        {hasNext && (
          <FeedPageLink href={routes.communities(locale, page + 1, query)} rel="next" className="self-end">
            {t.feed.next}
          </FeedPageLink>
        )}
      </ListPanel>
    </main>
  );
}
