"use client";

import { Bookmark } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { toggleSaved, useSaved } from "@/lib/use-saved";
import { cn } from "@/lib/utils";
import { tip } from "@/lib/tip";

/**
 * The bookmark (owner's call, 2026-12-11). The page around it is one cached
 * render for everyone, so whether this visitor saved the event is asked from
 * the browser; a guest who presses it signs in first and comes back here.
 *
 * "pill" is the labelled button of the event page, "icon" the round one laid
 * on a card's picture, above the link that covers the card; the caller places
 * it (absolute), which also lifts it over that link.
 */
export function SaveButton({
  slug,
  locale,
  labels,
  variant,
  className,
}: {
  slug: string;
  locale: Locale;
  labels: { save: string; unsave: string };
  variant: "pill" | "icon";
  className?: string;
}) {
  const saved = useSaved();
  const router = useRouter();
  const pathname = usePathname();
  const on = saved?.has(slug) ?? false;
  const label = on ? labels.unsave : labels.save;

  async function press(event: React.MouseEvent) {
    // On a card the whole card is a link; the bookmark is not part of it.
    event.preventDefault();
    event.stopPropagation();
    if (saved === null || !(await toggleSaved(slug, !on))) {
      router.push(routes.signIn(locale, pathname));
    }
  }

  const icon = <Bookmark className={cn("h-4 w-4", on && "fill-current")} aria-hidden />;
  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={press}
        aria-pressed={on}
        aria-label={label}
        {...tip(on ? "eventUnsave" : "eventSave")}
        className={cn(
          "z-10 flex h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full bg-white text-neutral-800 shadow-md ring-1 ring-black/5 transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
          on && "text-primary",
          className,
        )}
      >
        {icon}
      </button>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      onClick={press}
      aria-pressed={on}
      {...tip(on ? "eventUnsave" : "eventSave")}
      className={cn("h-11 gap-2 rounded-full px-4", on && "border-primary/40 text-primary", className)}
    >
      {icon}
      {label}
    </Button>
  );
}
