import { cn } from "@/lib/utils";

/**
 * "Test" on a group or event that only tries the site out (owner's call,
 * 2026-12-02). The operator sets the flag in the database; the badge is the
 * one place it shows, so cards and pages mark it alike. `hint` says what it
 * means, on hover and to a screen reader.
 */
export function TestBadge({ label, hint, className }: { label: string; hint: string; className?: string }) {
  return (
    <span
      title={hint}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-foreground/25 bg-foreground/5 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-foreground/75 uppercase",
        className,
      )}
    >
      {label}
      <span className="sr-only">: {hint}</span>
    </span>
  );
}
