"use client";

import { Check, List, Map as MapIcon, Menu, Monitor, Moon, Scale, Sun, UserRound, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import { LanguageMenu } from "@/components/language-menu";
import { LogoMark } from "@/components/logo-mark";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Dictionary } from "@/lib/dictionaries";
import { legalLinks } from "@/lib/footer-links";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { tip } from "@/lib/tip";
import { useHoverMenu } from "@/lib/use-hover-menu";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";

/**
 * The working version's navigation: logo, Map, Events and Groups, the language menu,
 * the theme menu and the account link, a hamburger on mobile. Language and theme
 * are menus of the same kind, opening downwards; in the mobile panel the account
 * is a labelled row like the sections, not a bare icon.
 *
 * The account link is the same for everyone and does not know whether anyone
 * is signed in: knowing would mean reading the session on every page, and
 * every public page would stop being a cached render. The account page itself
 * sends a signed-out visitor on to the sign-in page.
 *
 * Drawn as islands (owner's call, 2026-10-20): every item is its own pill on a
 * transparent bar, so on the map page the bar floats over the map with nothing
 * but the pills covering it. The bar is HEADER_HEIGHT tall; the map page pulls
 * itself up under it by that much.
 */

type HeaderText = Pick<Dictionary, "site" | "nav" | "footer">;

/** One island: the look every item of the bar shares. 44px to the touch on phones, 40px with a mouse. */
const PILL =
  "flex h-11 lg:h-10 items-center rounded-full border bg-card/95 shadow-md backdrop-blur transition-[color,background-color,border-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none " +
  // One light for every button of the bar: logo, sections, language, theme,
  // account, menu. On hover, and while a menu it opens is open.
  "hover:border-primary/50 hover:ring-4 hover:ring-primary/20 data-[state=open]:border-primary/50 data-[state=open]:ring-4 data-[state=open]:ring-primary/20";

/**
 * The two groups the pills sit in, left (logo, sections) and right (language,
 * theme, account): panes of glass (globals.css, `glass`) so they stand out from
 * any page and from the map (owner's call, 2026-11-23).
 */
const ISLAND = "pointer-events-auto flex items-center gap-1.5 rounded-full p-1 glass";

/** The sections over the one shared map ((atlas)/layout.tsx), by their place in the header: map, events, groups. */
const ATLAS = new Set([1, 2, 3]);

export function SiteHeader({ locale, t }: { locale: Locale; t: HeaderText }) {
  return <SiteHeaderBar locale={locale} t={t} pathname={usePathname()} />;
}

/** The same bar before the path is known: rendered inside Suspense's fallback. */
export function SiteHeaderBar({ locale, t, pathname = "" }: { locale: Locale; t: HeaderText; pathname?: string }) {
  // The mobile menu is open for the page it was opened on: any navigation closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // "/de/account/events/new" → section "account", sub "events": each item lights for
  // its own part of the site only, never for an address that merely contains its word.
  const [, , section = "", sub = ""] = pathname.split("/");
  const onMap = section === "map";
  // One's own, the saved events and the archive are tabs under /events/ (components/events-nav.tsx);
  // the editor of one's events belongs with them too.
  const onEvents = section === "events" || section === "event" || (section === "account" && sub === "events");
  // "/de" only; an unknown path (the fallback before it is read) lights nothing.
  const onHome = pathname !== "" && section === "";

  // The sections in the order the header shows them; going to one further left
  // brings the page in from the left, further right from the right (owner's call,
  // 2026-12-10). Among the map, the events and the groups, which share the map
  // behind them, nothing slides: the list island grows, or the panel stays (2026-12-11).
  // The account (with sign-in and moderation) is the last island on the right.
  const accountActive = (section === "account" && !onEvents) || section === "sign-in" || section === "moderation";
  const here = onHome ? 0 : onMap ? 1 : onEvents ? 2 : section === "communities" ? 3 : accountActive ? 4 : -1;
  const slide = (to: number): string[] => {
    if (to === here) {
      return [];
    }
    if (ATLAS.has(here) && ATLAS.has(to)) {
      return ["list-grow"];
    }
    // Anywhere else (an event, the account) the home page is to the left of it and the rest to the right.
    return [to < here || (here === -1 && to === 0) ? "nav-from-left" : "nav-from-right"];
  };

  const links = [
    { href: routes.map(locale), label: t.nav.map, icon: MapIcon, active: onMap, types: slide(1), tip: "navMap" as const },
    { href: routes.feed(locale), label: t.nav.events, icon: List, active: onEvents, types: slide(2), tip: "navEvents" as const },
    {
      href: routes.communities(locale),
      label: t.nav.communities,
      icon: Users,
      active: section === "communities" || section === "community",
      types: slide(3),
      tip: "navGroups" as const,
    },
  ];

  const accountLink = (
    <Link
      href={routes.account(locale)}
      transitionTypes={slide(4)}
      aria-label={t.nav.account}
      {...tip("navAccount")}
      aria-current={accountActive ? "page" : undefined}
      // A plain link, never prefetched: the page behind it reads the session.
      prefetch={false}
      onClick={close}
      className={cn(
        PILL,
        "w-11 justify-center lg:w-10",
        accountActive ? "border-primary/30 bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
      )}
    >
      <UserRound className="h-4 w-4" />
    </Link>
  );

  const languageMenu = (align: "start" | "end") => (
    <LanguageMenu
      align={align}
      locale={locale}
      pathname={pathname}
      label={t.nav.language}
      onNavigate={close}
      className={cn(PILL, "cursor-pointer text-foreground hover:bg-muted data-[state=open]:bg-muted")}
    />
  );

  return (
    // pointer-events-none on the bar and back on each island: the gaps between
    // the islands are not the header's, a click there reaches the page below.
    // The bar itself is clear on every page, so what scrolls up passes under the
    // glass and shows through it (owner's call, 2026-11-23).
    // Its own layer in a page transition, kept on top (globals.css): the header never
    // leaves the screen while the page under it changes (owner's call, 2026-12-10).
    <header className="pointer-events-none sticky top-0 z-50 [view-transition-name:site-header] print:hidden">
      {/* The bar spans the window on every page (owner's call, 2026-11-23): logo and sections at the left edge, language, theme and account at the right. */}
      <div className="flex h-16 items-center justify-between gap-2 px-3">
        <div className={ISLAND}>
          {/* The home page's item: it lights like every other section when you are on it. */}
          <Link
            href={routes.home(locale)}
            transitionTypes={slide(0)}
            aria-current={onHome ? "page" : undefined}
            {...tip("navHome")}
            className={cn(
              PILL,
              "pointer-events-auto group gap-2 px-4 text-base font-bold",
              onHome ? "border-primary/30 bg-primary text-primary-foreground hover:bg-primary/90" : "hover:bg-muted",
            )}
          >
            <LogoMark className={onHome ? "bg-primary-foreground" : undefined} />
            <span className="hidden transition-transform duration-200 group-hover:scale-105 sm:inline-block">
              {t.site.name}
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 lg:flex">
            {links.map(({ href, label, icon: Icon, active, types, tip: tipKey }) => (
              <Link
                key={href}
                href={href}
                transitionTypes={types}
                aria-current={active ? "page" : undefined}
                {...tip(tipKey)}
                className={cn(
                  PILL,
                  "pointer-events-auto gap-1.5 px-4 text-sm font-medium",
                  active
                    ? "border-primary/30 bg-primary text-primary-foreground hover:bg-primary/90"
                    : "text-foreground hover:bg-muted",
                )}
              >
                <Icon className="h-4 w-4" /> {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className={ISLAND}>
          <div className="hidden items-center gap-1.5 lg:flex">
            {languageMenu("end")}
            <ThemeMenu t={t} align="end" />
            <LegalMenu locale={locale} t={t} />
            {accountLink}
          </div>

          <button
            type="button"
            aria-label={t.nav.menu}
            aria-expanded={open}
            onClick={() => setOpenOn(open ? null : pathname)}
            className={cn(PILL, "w-11 justify-center text-foreground hover:bg-muted lg:hidden")}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        // Over the page, not in its flow: opening the menu must not push the map or the list down.
        <div className="pointer-events-auto absolute inset-x-3 top-full flex flex-col gap-2 rounded-2xl border bg-card/95 p-3 shadow-xl backdrop-blur lg:hidden">
          {links.map(({ href, label, icon: Icon, active, types }) => (
            <Link
              key={href}
              href={href}
              transitionTypes={types}
              onClick={close}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
                active ? "border-primary/30 bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
          <Link
            href={routes.account(locale)}
            transitionTypes={slide(4)}
            prefetch={false}
            onClick={close}
            aria-current={accountActive ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
              accountActive ? "border-primary/30 bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
            )}
          >
            <UserRound className="h-4 w-4" /> {t.nav.account}
          </Link>
          <div className="flex items-center gap-2 border-t pt-3">
            {languageMenu("start")}
            <ThemeMenu t={t} align="start" />
          </div>
          {/* The imprint one tap away on every page (§ 5 DDG): on a phone the footer of a growing list is out of reach. */}
          <nav aria-label={t.footer.legalNotice} className="flex flex-wrap gap-x-5 border-t pt-1 text-sm text-muted-foreground">
            {legalLinks(locale, t).map(({ href, label }) => (
              <Link key={href} href={href} onClick={close} className="flex min-h-11 items-center hover:text-foreground">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

const THEMES = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
] as const;

/**
 * Light, dark or as the device: a menu like the language one, the button shows
 * what is set. The list opens under a resting mouse; a press on the button
 * steps to the next one, light, dark, device and round again (owner's call, 2026-12-10).
 */
/**
 * Imprint, privacy and terms behind one button on a wide screen (owner's call,
 * 2026-12-11): a labelled way to the imprint from every page (§ 5 DDG), now that
 * the floating island is gone. On a phone the menu panel lists them.
 */
function LegalMenu({ locale, t }: { locale: Locale; t: HeaderText }) {
  // Opens under a resting mouse like the other menus; a press opens it too.
  const menu = useHoverMenu();
  return (
    <DropdownMenu modal={false} open={menu.open} onOpenChange={menu.onOpenChange}>
      <DropdownMenuTrigger
        {...menu.trigger}
        aria-label={t.nav.legal}
        className={cn(PILL, "w-11 cursor-pointer justify-center text-foreground hover:bg-muted data-[state=open]:bg-muted lg:w-10")}
      >
        <Scale className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" {...menu.content}>
        {legalLinks(locale, t).map(({ href, label }) => (
          <DropdownMenuItem key={href} asChild>
            <Link href={href}>{label}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ThemeMenu({ t, align }: { t: HeaderText; align: "start" | "end" }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const current = THEMES.find((each) => each.value === (mounted ? theme : "system")) ?? THEMES[2];
  const Icon = current.icon;
  const label = `${t.nav.theme.toggle}: ${t.nav.theme[current.value]}`;
  const menu = useHoverMenu(() => setTheme(THEMES[(THEMES.indexOf(current) + 1) % THEMES.length].value));

  return (
    <DropdownMenu modal={false} open={menu.open} onOpenChange={menu.onOpenChange}>
      <DropdownMenuTrigger
        {...menu.trigger}
        aria-label={label}
        title={label}
        className={cn(PILL, "w-11 cursor-pointer justify-center text-foreground hover:bg-muted data-[state=open]:bg-muted lg:w-10")}
      >
        <Icon className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} {...menu.content}>
        {THEMES.map(({ value, icon: ItemIcon }) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => setTheme(value)}
            className={value === current.value ? "font-semibold" : undefined}
          >
            <span className="flex items-center gap-2">
              <ItemIcon aria-hidden className="h-4 w-4 text-muted-foreground" />
              {t.nav.theme[value]}
            </span>
            {value === current.value ? <Check aria-hidden className="h-4 w-4 text-primary" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
