"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { recordVisit } from "@/lib/navigation-trail";

/** Feeds lib/navigation-trail.ts from the router. Renders nothing; needs a Suspense boundary. */
export function NavigationTrail() {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  useEffect(() => {
    const from = document.referrer ? new URL(document.referrer) : null;
    const referrer = from?.origin === window.location.origin ? from.pathname + from.search : null;
    recordVisit(query ? `${pathname}?${query}` : pathname, referrer);
  }, [pathname, query]);

  return null;
}
