import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PersonalEventsTab, personalTabMetadata } from "@/components/personal-events-tab";
import { isLocale } from "@/lib/locales";

export async function generateMetadata({ params }: PageProps<"/[locale]/events/saved/past">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return personalTabMetadata(locale, "saved", "past");
}

export const instant = false;

export default async function SavedPastPage({ params, searchParams }: PageProps<"/[locale]/events/saved/past">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return <PersonalEventsTab tab="saved" when="past" locale={locale} query={await searchParams} />;
}
