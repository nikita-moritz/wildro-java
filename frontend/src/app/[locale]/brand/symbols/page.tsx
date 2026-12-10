import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ACTIVITY_COLOR, ACTIVITY_ICON, DIFFICULTY_STYLE } from "@/components/activity";
import { ActivityMarker, MapCentreMark } from "@/components/activity-marker";
import { BackLink } from "@/components/back-link";
import { SiteFooter } from "@/components/site-footer";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { alternatesFor } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { ACTIVITY_TYPES, DIFFICULTIES } from "@/lib/vocabulary";

export async function generateMetadata({ params }: PageProps<"/[locale]/brand/symbols">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale).symbols;
  return { title: t.title, description: t.lead, alternates: alternatesFor(routes.symbols, locale) };
}

/**
 * What every sign means (owner's call, 2026-12-10): the activities with their
 * marker, colour and small icon, the difficulty chips, and the map's own signs.
 * Drawn from the same code as the map and the cards (activity.tsx,
 * activity-marker.tsx), so it never shows a sign the site no longer uses.
 */
export default async function SymbolsPage({ params }: PageProps<"/[locale]/brand/symbols">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);
  const s = t.symbols;

  return (
    <>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-14 px-4 py-10">
        <div className="flex flex-col gap-3">
          <BackLink href={routes.brand(locale)} label={t.brand.title} />
          <h1 className="text-3xl font-semibold tracking-tight">{s.title}</h1>
          <p className="max-w-2xl text-muted-foreground">{s.lead}</p>
        </div>

        <section className="flex flex-col gap-5">
          <Heading title={s.activitiesTitle} lead={s.activitiesLead} />
          <ul className="grid gap-3 sm:grid-cols-2">
            {ACTIVITY_TYPES.map((type) => {
              const Icon = ACTIVITY_ICON[type];
              return (
                <li key={type} className="flex items-start gap-4 rounded-2xl border bg-card p-4">
                  <ActivityMarker type={type} size={48} className="shrink-0" />
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold" style={{ color: ACTIVITY_COLOR[type] }}>
                        {t.activity[type]}
                      </span>
                      {/* As the cards show it beside the name. */}
                      <span className="flex items-center gap-1 rounded-full border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        <Icon className="h-2.5 w-2.5" aria-hidden />
                        {t.activity[type]}
                      </span>
                    </span>
                    <span className="text-sm text-muted-foreground">{s.activity[type]}</span>
                    <code className="text-xs text-muted-foreground/80">{ACTIVITY_COLOR[type]}</code>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-5">
          <Heading title={s.difficultyTitle} lead={s.difficultyLead} />
          <ul className="grid gap-3 sm:grid-cols-3">
            {DIFFICULTIES.map((level) => (
              <li key={level} className="flex flex-col items-start gap-2 rounded-2xl border bg-card p-4">
                <span className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", DIFFICULTY_STYLE[level].chip)}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", DIFFICULTY_STYLE[level].dot)} aria-hidden />
                  {t.difficulty[level]}
                </span>
                <span className="text-sm text-muted-foreground">{s.difficulty[level]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-5">
          <Heading title={s.mapTitle} />
          <ul className="grid gap-3 sm:grid-cols-3">
            <MapSign title={s.cluster} text={s.clusterText}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground ring-6 ring-primary/25">
                5
              </span>
            </MapSign>
            <MapSign title={s.centre} text={s.centreText}>
              <MapCentreMark />
            </MapSign>
            <MapSign title={s.location} text={s.locationText}>
              {/* Mapbox's own dot for the visitor's position. */}
              <span className="block h-4 w-4 rounded-full border-2 border-white bg-[#1da1f2] shadow-[0_0_3px_rgb(0_0_0/0.35)] ring-8 ring-[#1da1f2]/20" />
            </MapSign>
          </ul>
        </section>
      </main>
      <SiteFooter locale={locale} t={t} />
    </>
  );
}

function Heading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {lead && <p className="max-w-2xl text-sm text-muted-foreground">{lead}</p>}
    </div>
  );
}

function MapSign({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      {/* The signs sit on the map's own ground colour, as they do on the map. */}
      <span aria-hidden className="flex h-20 items-center justify-center rounded-xl bg-[#e8e6dc] dark:bg-[#2b2b2b]">
        {children}
      </span>
      <span className="font-medium">{title}</span>
      <span className="text-sm text-muted-foreground">{text}</span>
    </li>
  );
}
