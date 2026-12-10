import Link from "next/link";

import type { Dictionary } from "@/lib/dictionaries";
import { legalLinks } from "@/lib/footer-links";
import type { Locale } from "@/lib/locales";
import { cn } from "@/lib/utils";

/**
 * Impressum and Datenschutz, one click away from every page (§ 5 DDG), on pages
 * where the footer is not in reach: the map has none, and the events list keeps
 * pushing its own down while it grows. Where it sits, and from which width it
 * floats, is the page's call; the floating look is the `legal-island` utility
 * in globals.css, written once for both.
 */
/**
 * Floating in the bottom left corner of a page without a footer in reach, from
 * the width where there is room beside the column; narrower screens have the
 * same links in the menu (site-header.tsx).
 */
export const FLOATING_LEGAL_ISLAND =
  "legal-island fixed bottom-3 left-3 z-30 hidden gap-1 lg:flex lg:flex-col 2xl:flex-row";

/**
 * Under a list island over the map, the same width as it: the map's own list
 * and the events panel, which sit where the map's list does.
 */
export const PANEL_LEGAL_ISLAND =
  "legal-island fixed bottom-3 left-3 z-30 hidden gap-1 md:grid md:w-96 md:grid-cols-3";

export function LegalIsland({
  locale,
  t,
  className,
}: {
  locale: Locale;
  t: Pick<Dictionary, "footer">;
  className?: string;
}) {
  return (
    <nav aria-label={t.footer.legalNotice} className={cn("flex gap-4 text-xs text-muted-foreground", className)}>
      {legalLinks(locale, t).map(({ href, label }) => (
        <Link key={href} href={href} className="hover:text-foreground">
          {label}
        </Link>
      ))}
    </nav>
  );
}

