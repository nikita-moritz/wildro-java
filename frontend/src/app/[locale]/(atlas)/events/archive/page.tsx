import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { eventCardText } from "@/components/event-list-item";
import { EventsPanel } from "@/components/events-panel";
import { FeedList } from "@/components/feed-list";
import { FeedPageLink } from "@/components/feed-pagination";
import { getDictionary } from "@/lib/dictionaries";
import { getArchive } from "@/lib/events-api";
import { filterToParams, isEmptyFilter, parseFilter } from "@/lib/feed-filter";
import { parseFeedPage } from "@/lib/feed-page";
import { searchWords } from "@/lib/highlight";
import { isLocale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/events/archive">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const page = parseFeedPage((await searchParams).page);
  if (page === null) {
    notFound();
  }
  const t = getDictionary(locale);
  return {
    title: page > 1 ? `${t.archive.title} · ${page}` : t.archive.title,
    description: t.archive.lead,
    alternates: alternatesFor((each) => routes.archive(each, page), locale),
  };
}

export const instant = false;

/**
 * Published events that are over, the most recent first (owner's call,
 * 2026-12-11), in black and white. The feed's page in every other way: the same
 * filters, and the list grows while scrolling, with ?page= for crawlers.
 */
export default async function ArchivePage({ params, searchParams }: PageProps<"/[locale]/events/archive">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const query = await searchParams;
  const page = parseFeedPage(query.page);
  if (page === null) {
    notFound();
  }
  const filter = parseFilter(query);
  const archive = await getArchive(locale, page, filter);
  if (page > 1 && archive.items.length === 0) {
    notFound();
  }
  const t = getDictionary(locale);
  const filterQuery = filterToParams(filter);

  return (
    <main className="relative isolate flex flex-1 flex-col">
      <EventsPanel current="archive" locale={locale} t={t} title={t.archive.title} action={routes.archive(locale)} filter={filter}>
        {page > 1 && (
          <FeedPageLink href={routes.archive(locale, page - 1, filterQuery)} rel="prev" className="self-start">
            {t.archive.previous}
          </FeedPageLink>
        )}

        {archive.items.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {isEmptyFilter(filter) ? t.archive.empty : t.feed.filteredEmpty}
          </p>
        ) : (
          <FeedList
            key={page}
            list="archive"
            locale={locale}
            initialItems={archive.items}
            page={page}
            hasNext={archive.hasNext}
            query={filterQuery.toString()}
            words={searchWords(filter.q)}
            text={eventCardText(t)}
            t={{ next: t.archive.next, loading: t.feed.loading, loadFailed: t.feed.loadFailed, retry: t.feed.retry }}
          />
        )}
      </EventsPanel>
    </main>
  );
}
