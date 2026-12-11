import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GroupsTab } from "@/components/community/groups-tab";
import { listCommunities } from "@/lib/communities";
import { getDictionary } from "@/lib/dictionaries";
import { parseGroupFilter } from "@/lib/group-filter";
import { isLocale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/communities">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale).community;
  return {
    title: t.listTitle,
    description: t.listLead,
    alternates: alternatesFor((l) => routes.communities(l), locale),
  };
}

export const instant = false;

/**
 * All active groups (SPEC.md §18.3), in the events' panel over the map with the
 * same filters (owner's call, 2026-12-11). Indexable: groups are search traffic.
 * A filtered or reordered list is closed to crawlers like the feed's filters (robots.ts).
 */
export default async function CommunitiesPage({ params, searchParams }: PageProps<"/[locale]/communities">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const query = await searchParams;
  const page = Math.max(1, Math.min(50, Number(query.page) || 1));
  const filter = parseGroupFilter(query);
  const list = await listCommunities(page, { ...filter, role: null });
  return (
    <GroupsTab
      tab="all"
      locale={locale}
      t={getDictionary(locale)}
      filter={{ ...filter, role: null }}
      groups={list.items}
      page={page}
      hasNext={list.hasNext}
    />
  );
}
