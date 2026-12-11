import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PersonalEventsTab, personalTabMetadata } from "@/components/personal-events-tab";
import { isLocale } from "@/lib/locales";

export async function generateMetadata({ params }: PageProps<"/[locale]/events/saved">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return personalTabMetadata(locale, "saved", "upcoming");
}

export const instant = false;

export default async function SavedPage({ params, searchParams }: PageProps<"/[locale]/events/saved">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return <PersonalEventsTab tab="saved" when="upcoming" locale={locale} query={await searchParams} />;
}
