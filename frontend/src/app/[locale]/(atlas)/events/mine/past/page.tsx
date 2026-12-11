import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PersonalEventsTab, personalTabMetadata } from "@/components/personal-events-tab";
import { isLocale } from "@/lib/locales";

export async function generateMetadata({ params }: PageProps<"/[locale]/events/mine/past">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return personalTabMetadata(locale, "mine", "past");
}

export const instant = false;

export default async function MinePastPage({ params, searchParams }: PageProps<"/[locale]/events/mine/past">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return <PersonalEventsTab tab="mine" when="past" locale={locale} query={await searchParams} />;
}
