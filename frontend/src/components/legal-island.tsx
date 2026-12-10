import Link from "next/link";

import type { Dictionary } from "@/lib/dictionaries";
import { footerLinks } from "@/lib/footer-links";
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
  "legal-island fixed bottom-3 left-3 z-30 hidden lg:flex lg:flex-col lg:gap-1 2xl:flex-row 2xl:gap-x-4";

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
      {footerLinks(locale, t).map(({ href, label }) => (
        <Link key={href} href={href} className="hover:text-foreground">
          {label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The island beside a page's column, for a page that has a footer the island
 * must never cover (the events list, the groups). From xl on it sits in the
 * margin: the box is the height of the page and the island sticks to the
 * bottom of the screen inside it, so it stops above the footer. One row where
 * the margin is wide enough (2xl), stacked where it is not. Below xl it is a row
 * in the page; a page that wants it only in the margin hides the box there.
 * The box's positioned ancestor must span the page's width, not its column.
 */
export function MarginLegalIsland({
  locale,
  t,
  boxClassName,
  className,
}: {
  locale: Locale;
  t: Pick<Dictionary, "footer">;
  boxClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        // pb-3: where the box ends at the footer, the island keeps the same gap above it as from the screen edge.
        "hidden lg:block xl:pointer-events-none xl:absolute xl:inset-y-0 xl:left-3 xl:z-30 xl:flex xl:flex-col xl:justify-end xl:pb-3",
        boxClassName,
      )}
    >
      <LegalIsland
        locale={locale}
        t={t}
        className={cn(
          "legal-island flex-wrap gap-x-4 gap-y-1 xl:pointer-events-auto xl:sticky xl:bottom-3 xl:flex-col xl:gap-1 2xl:flex-row 2xl:gap-x-4",
          className,
        )}
      />
    </div>
  );
}
