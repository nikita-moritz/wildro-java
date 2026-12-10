"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

import { BackLink } from "@/components/back-link";
import type { Locale } from "@/lib/locales";
import { getServerTrail, getTrail, subscribeTrail } from "@/lib/navigation-trail";
import { routes } from "@/lib/routes";

/**
 * "Back" on an event: to the list or the map the visitor came from, filters and
 * page included; from a link in a chat there is none, so to the list. Straight
 * from there it is the browser's own step back, which also keeps the scroll
 * position and the events already loaded.
 */
export function EventBackLink({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();
  const { list, previous } = useSyncExternalStore(subscribeTrail, getTrail, getServerTrail);
  // In this page's language: the visitor may have switched it since.
  const href = list?.replace(/^\/[a-z]{2}\//, `/${locale}/`) ?? routes.feed(locale);

  function stepBack(event: React.MouseEvent) {
    // A new tab or window gets the address; a tab opened on the event has nothing to step back to.
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (plain && previous === href && window.history.length > 1) {
      event.preventDefault();
      router.back();
    }
  }

  return <BackLink href={href} label={label} onClick={stepBack} />;
}
