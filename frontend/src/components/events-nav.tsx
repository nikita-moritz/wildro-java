import { Archive, Bookmark, CalendarDays, UserRound } from "lucide-react";
import Link from "next/link";

import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type EventsTab = "all" | "mine" | "saved" | "archive";

/**
 * The tabs over the events (owner's call, 2026-12-11): every event, one's own,
 * the saved ones and the archive. The same row on each of the four pages, the
 * current one filled. The personal two are not prefetched: they read the session.
 */
export function EventsNav({
  current,
  locale,
  t,
  className,
}: {
  current: EventsTab;
  locale: Locale;
  t: Dictionary["eventsNav"];
  className?: string;
}) {
  const tabs = [
    { key: "all", href: routes.feed(locale), label: t.all, icon: CalendarDays, personal: false },
    { key: "mine", href: routes.myEvents(locale), label: t.mine, icon: UserRound, personal: true },
    { key: "saved", href: routes.saved(locale), label: t.saved, icon: Bookmark, personal: true },
    { key: "archive", href: routes.archive(locale), label: t.archive, icon: Archive, personal: false },
  ] as const;

  return (
    <nav aria-label={t.label} className={cn("flex flex-wrap gap-1.5", className)}>
      {tabs.map(({ key, href, label, icon: Icon, personal }) => (
        <Link
          key={key}
          href={href}
          prefetch={personal ? false : undefined}
          aria-current={key === current ? "page" : undefined}
          className={cn(
            "flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors pointer-coarse:h-11",
            key === current
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
