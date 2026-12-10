import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";

type FooterLink = { href: string; label: string };

/**
 * What the law asks for on every page (imprint, § 5 DDG; privacy) and the terms
 * people sign up under: the island over a page without a footer and the phone
 * menu. The imprint comes first.
 */
export function legalLinks(locale: Locale, t: Pick<Dictionary, "footer">): FooterLink[] {
  return [
    { href: routes.legalNotice(locale), label: t.footer.legalNotice },
    { href: routes.privacy(locale), label: t.footer.privacy },
    { href: routes.terms(locale), label: t.footer.terms },
  ];
}

/** The footer's links: the legal ones and the brand page, which is for press and partners (owner's call, 2026-12-10). */
export function footerLinks(locale: Locale, t: Pick<Dictionary, "footer">): FooterLink[] {
  return [...legalLinks(locale, t), { href: routes.brand(locale), label: t.footer.brand }];
}
