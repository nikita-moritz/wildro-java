import { dateLeaf } from "@/lib/format";
import type { Locale } from "@/lib/locales";
import { cn } from "@/lib/utils";

/**
 * The start day as a small calendar leaf laid on a card's picture, so the date
 * is the first thing read (owner's call, 2026-12-10). White whatever the theme:
 * it sits on a photo, not on the page.
 */
export function DateLeaf({ iso, locale, className }: { iso: string; locale: Locale; className?: string }) {
  const { weekday, day, month } = dateLeaf(iso, locale);
  return (
    <span
      className={cn(
        "flex w-11 flex-col items-center rounded-lg bg-white py-1 leading-none text-neutral-900 shadow-md ring-1 ring-black/5",
        className,
      )}
    >
      <span className="text-[0.625rem] font-semibold tracking-wide text-neutral-500 uppercase">{weekday}</span>
      <span className="mt-0.5 text-lg font-bold tabular-nums">{day}</span>
      <span className="text-[0.625rem] font-medium text-neutral-600">{month}</span>
    </span>
  );
}
