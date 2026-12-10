import { ArrowRight, Calendar, CalendarPlus, ExternalLink, Footprints, MapPin, Share2, SlidersHorizontal, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { EventTeaser } from "@/components/event-teaser";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { getDictionary, type Dictionary } from "@/lib/dictionaries";
import { brand } from "@/lib/env";
import { getFeed } from "@/lib/events-api";
import { isLocale, type Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { alternatesFor } from "@/lib/seo";

/**
 * The landing page: what the site is, one main action and the next events on the
 * first screen; below them, briefly, how it works and making your own (create an
 * event, start a group, share them). Signing in is asked on the way, by the pages
 * these buttons lead to.
 */

const PREVIEW_COUNT = 6;

const STEP_ICONS = [MapPin, SlidersHorizontal, ExternalLink, Footprints];
const ORGANISE_ICONS = [CalendarPlus, Users, Share2];

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);
  return {
    // Topic and region first, for search; the brand comes last, as on every other page.
    title: { absolute: `${t.site.homeTitle} · ${brand().name}` },
    alternates: alternatesFor(routes.home, locale),
  };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);
  const l = t.home;

  return (
    <>
      <main className="flex-1">
        {/* Short, so the first event is on the first screen of a phone and a laptop alike. */}
        <section className="border-b">
          <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-6 sm:pt-6">
            <h1 className="max-w-3xl text-3xl leading-[1.1] font-bold tracking-tight sm:text-5xl">
              {l.title1} <span className="text-primary">{l.title2}</span>
            </h1>

            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">{l.subtitle}</p>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Button asChild size="lg" className="h-12 gap-2 px-6 text-base">
                <Link href={routes.map(locale)}>
                  {l.primaryCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              {/* A link, not a second button: one main action. */}
              <Link
                href={routes.newEvent(locale)}
                prefetch={false}
                className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <CalendarPlus className="h-4 w-4" />
                {l.secondaryCta}
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-4 py-6">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">{l.upcomingTitle}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{l.upcomingSubtitle}</p>
            </div>
            <Link
              href={routes.feed(locale)}
              className="hidden shrink-0 items-center gap-1.5 text-sm font-medium text-primary hover:underline sm:flex"
            >
              {l.upcomingCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <Suspense fallback={<TeaserSkeleton />}>
            <UpcomingTeasers locale={locale} t={t} />
          </Suspense>

          <Link
            href={routes.feed(locale)}
            className="mt-4 flex min-h-11 items-center justify-center gap-1.5 text-sm font-medium text-primary hover:underline sm:hidden"
          >
            {l.upcomingCta}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className="border-y bg-muted/30">
          <div className="mx-auto w-full max-w-5xl px-4 py-8">
            <h2 className="text-xl font-bold tracking-tight">{l.featuresTitle}</h2>
            <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
              {l.features.map((feature, index) => {
                const Icon = STEP_ICONS[index] ?? MapPin;
                return (
                  <li key={feature} className="flex items-center gap-3 text-sm font-medium">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-card">
                      <Icon className="h-4 w-4 text-primary" aria-hidden />
                    </span>
                    {feature}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-4 py-8">
          <h2 className="text-xl font-bold tracking-tight">{l.organiseTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{l.organiseSubtitle}</p>
          <ul className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
            {l.organise.map((item, index) => {
              const Icon = ORGANISE_ICONS[index] ?? CalendarPlus;
              return (
                <li key={item} className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="h-4 w-4 text-primary" aria-hidden />
                  {item}
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="outline" className="h-11 px-5">
              <Link href={routes.newEvent(locale)} prefetch={false}>
                {l.secondaryCta}
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 px-5">
              <Link href={routes.newCommunity(locale)} prefetch={false}>
                {l.organiseGroup}
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} t={t} />
    </>
  );
}

async function UpcomingTeasers({ locale, t }: { locale: Locale; t: Dictionary }) {
  // At request time, not at build: the machine that builds has no event service
  // to ask, and the list is cached per tag once asked. Past events must also
  // drop out as time passes, which a list frozen at build would not do.
  await connection();
  const feed = await getFeed(locale, 1);
  const events = feed.items.slice(0, PREVIEW_COUNT);

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-14 text-center">
        <Calendar className="h-8 w-8 text-muted-foreground/40" />
        <p className="font-medium">{t.home.emptyTitle}</p>
        <p className="max-w-xs text-sm text-muted-foreground">{t.home.emptySubtitle}</p>
      </div>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventTeaser key={event.slug} event={event} locale={locale} t={t} />
      ))}
    </div>
  );
}

function TeaserSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: PREVIEW_COUNT }, (_, index) => (
        <div key={index} className="h-72 animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}
