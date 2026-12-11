import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EventListItem, eventCardText } from "@/components/event-list-item";
import { EventsPanel } from "@/components/events-panel";
import { FeedPageLink } from "@/components/feed-pagination";
import { getDictionary } from "@/lib/dictionaries";
import { getArchive } from "@/lib/events-api";
import { parseFeedPage } from "@/lib/feed-page";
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
 * 2026-12-11). A page per address, with plain links to the next and the
 * previous one, like the feed without its script.
 */
export default async function ArchivePage({ params, searchParams }: PageProps<"/[locale]/events/archive">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const page = parseFeedPage((await searchParams).page);
  if (page === null) {
    notFound();
  }
  const archive = await getArchive(locale, page);
  if (page > 1 && archive.items.length === 0) {
    notFound();
  }
  const t = getDictionary(locale);
  const text = eventCardText(t);

  return (
      <main className="relative isolate flex flex-1 flex-col">
        <EventsPanel current="archive" locale={locale} t={t} title={t.archive.title}>
        {archive.items.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">{t.archive.empty}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {archive.items.map((event, index) => (
              <EventListItem key={event.slug} event={event} locale={locale} text={text} index={index} />
            ))}
          </ul>
        )}

        {(page > 1 || archive.hasNext) && (
          <div className="flex items-center justify-between gap-3">
            {page > 1 ? (
              <FeedPageLink href={routes.archive(locale, page - 1)} rel="prev">
                {t.archive.previous}
              </FeedPageLink>
            ) : (
              <span />
            )}
            {archive.hasNext && (
              <FeedPageLink href={routes.archive(locale, page + 1)} rel="next">
                {t.archive.next}
              </FeedPageLink>
            )}
          </div>
        )}
        </EventsPanel>
      </main>
  );
}
