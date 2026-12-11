import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EventListItem, eventCardText } from "@/components/event-list-item";
import { EventsNav } from "@/components/events-nav";
import { Notice } from "@/components/own/notice";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/locales";
import { requestTime } from "@/lib/request-time";
import { routes } from "@/lib/routes";
import { listSaved } from "@/lib/saved";
import { requireSignedIn } from "@/lib/signed-in-page";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/saved">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return { title: getDictionary(locale).saved.title, robots: { index: false, follow: false } };
}

export const instant = false;

/**
 * The events one saved (owner's call, 2026-12-11): what is ahead, soonest
 * first, and below it, folded, what is over, the most recent first.
 */
export default async function SavedPage({ params }: PageProps<"/[locale]/account/saved">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);
  const session = await requireSignedIn(locale, routes.saved(locale));
  const events = session ? await listSaved(session.jwt, locale) : null;
  const now = await requestTime();
  const isOver = (event: { startsAt: string; endsAt: string | null }) => Date.parse(event.endsAt ?? event.startsAt) < now;
  const ahead = (events ?? []).filter((event) => !isOver(event));
  const past = (events ?? []).filter(isOver).reverse();
  const text = eventCardText(t);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <EventsNav current="saved" locale={locale} t={t.eventsNav} />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t.saved.title}</h1>
        <p className="text-sm text-muted-foreground">{t.saved.lead}</p>
      </div>

      {events === null ? (
        <Notice text={t.auth.unavailable} tone="alert" />
      ) : events.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.saved.empty}</p>
      ) : (
        <>
          {ahead.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-medium text-muted-foreground">
                {t.saved.upcoming} ({ahead.length})
              </h2>
              <ul className="flex flex-col gap-3">
                {ahead.map((event, index) => (
                  <EventListItem key={event.slug} event={event} locale={locale} text={text} index={index} />
                ))}
              </ul>
            </section>
          )}
          {past.length > 0 && (
            <details className="flex flex-col gap-3" open={ahead.length === 0}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
                {t.saved.past} ({past.length})
              </summary>
              <ul className="flex flex-col gap-3">
                {past.map((event, index) => (
                  <EventListItem key={event.slug} event={event} locale={locale} text={text} index={index} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </main>
  );
}
