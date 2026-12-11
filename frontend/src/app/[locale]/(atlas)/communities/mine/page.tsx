import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GroupsTab } from "@/components/community/groups-tab";
import { myCommunityList } from "@/lib/communities";
import { getDictionary } from "@/lib/dictionaries";
import { parseGroupFilter } from "@/lib/group-filter";
import { isLocale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { requireSignedIn } from "@/lib/signed-in-page";

export async function generateMetadata({ params }: PageProps<"/[locale]/communities/mine">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return { title: getDictionary(locale).community.myTitle, robots: { index: false, follow: false } };
}

export const instant = false;

/** One's own groups, closed ones too, with one's role (owner's call, 2026-12-11): the groups list's second tab. */
export default async function MyCommunitiesPage({ params, searchParams }: PageProps<"/[locale]/communities/mine">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const filter = parseGroupFilter(await searchParams);
  const session = await requireSignedIn(locale, routes.myCommunities(locale));
  const groups = session ? await myCommunityList(session.jwt, filter) : null;
  return <GroupsTab tab="mine" locale={locale} t={getDictionary(locale)} filter={filter} groups={groups} />;
}
