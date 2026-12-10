import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { alternatesFor } from "@/lib/seo";

/**
 * The working version's full-screen map with the Filters button in the corner.
 * An interactive page with nothing in its HTML for a crawler to read, so it is
 * kept out of the index and the sitemap; the list is the indexable view of the
 * same events. "Near me" is left out here: the map is already about where.
 *
 * Laid out as islands over a full-screen map: the list on the left, the
 * filters on top. No footer; the imprint links sit under the list instead,
 * because they have to be reachable from every page (§ 5 DDG).
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/map">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);
  return {
    title: t.map.title,
    description: t.map.description,
    alternates: alternatesFor((each) => routes.map(each), locale),
    robots: { index: false, follow: true },
  };
}

export default async function MapPage({ params }: PageProps<"/[locale]/map">) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale);

  // The map, its list island and its filters are the shared layout's ((atlas)/layout.tsx),
  // so that going to the events list and back keeps the same map.
  return (
    <main>
      <h1 className="sr-only">{t.map.title}</h1>
    </main>
  );
}
