"use client";

import { Loader2, LocateFixed } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { DEFAULT_RADIUS_KM, filterToParams, type FeedFilter } from "@/lib/feed-filter";
import { askPosition } from "@/lib/geolocation";

/**
 * "Near me" in one press, beside the list's filter chips: the same search the
 * filters panel offers, without opening it. Hidden without JavaScript, which it needs.
 */
export function NearMeButton({
  action,
  filter,
  t,
}: {
  action: string;
  filter: FeedFilter;
  t: { nearMe: string; locating: string; locationDenied: string };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<"idle" | "locating" | "denied">("idle");
  const busy = state === "locating" || pending;

  async function search() {
    setState("locating");
    const position = await askPosition();
    if (!position) {
      setState("denied");
      return;
    }
    setState("idle");
    const near = { ...position, radiusKm: DEFAULT_RADIUS_KM };
    startTransition(() => router.push(`${action}?${filterToParams({ ...filter, near })}`, { scroll: false }));
  }

  return (
    <div className="hidden flex-wrap items-center gap-2 scripted:flex">
      <Button type="button" variant="outline" onClick={() => void search()} disabled={busy} className="h-11 gap-1.5 rounded-full px-4 lg:h-9">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LocateFixed className="h-4 w-4" aria-hidden />}
        {state === "locating" ? t.locating : t.nearMe}
      </Button>
      <p role="status" className="text-xs text-destructive">
        {state === "denied" ? t.locationDenied : ""}
      </p>
    </div>
  );
}
