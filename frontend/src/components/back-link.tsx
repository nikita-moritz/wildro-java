import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * The way back to the page above this one, the same on every page that has one:
 * an arrow and a word, 44px to the touch. A link to an address of this site
 * rather than a bare history.back(): someone who arrived from a search result
 * goes up the site, not back to the search engine (the event page's own variant,
 * event-back-link.tsx, steps back only to a list it knows it came from).
 */
export function BackLink({
  href,
  label,
  className,
  onClick,
}: {
  href: string;
  label: string;
  className?: string;
  onClick?: (event: React.MouseEvent) => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "-ml-2 flex min-h-11 w-fit items-center gap-1.5 rounded-full px-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      <ArrowLeft aria-hidden className="h-4 w-4" />
      {label}
    </Link>
  );
}
