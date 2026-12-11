import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PersonalEventsTab, personalTabMetadata } from "@/components/personal-events-tab";
import { isLocale } from "@/lib/locales";

export async function generateMetadata({ params }: PageProps<"/[locale]/events/mine">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return personalTabMetadata(locale, "mine", "upcoming");
}

export const instant = false;

export default async function MinePage({ params, searchParams }: PageProps<"/[locale]/events/mine">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return <PersonalEventsTab tab="mine" when="upcoming" locale={locale} query={await searchParams} />;
}
