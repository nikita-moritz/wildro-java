"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { MAP_CONSENT_KEY } from "@/components/map-consent";
import { readMapView, staticMapUrl } from "@/lib/map-style";

/** From the width where the events list is a panel over the map (events/page.tsx). */
const PANEL_FROM = "(min-width: 768px)";

/**
 * The map behind the events list (owner's call, 2026-12-10): a still picture
 * of the view the visitor last had on the map, so coming from it the list seems
 * to open over the same map. A picture, not a live map: nothing to touch here,
 * and no WebGL map to start for a background. It comes from Mapbox, so only
 * for a visitor who has allowed the map (map-consent.tsx); everyone else sees
 * the plain page behind the panel.
 */
export function MapBackdrop({ accessToken }: { accessToken: string }) {
  const { resolvedTheme } = useTheme();
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let allowed = false;
    try {
      allowed = window.localStorage.getItem(MAP_CONSENT_KEY) === "granted";
    } catch {
      // Storage blocked: no consent on record, so no picture.
    }
    if (!allowed || !window.matchMedia(PANEL_FROM).matches) {
      return;
    }
    // Consent and the last view exist only in the browser, so they can only be read after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSrc(staticMapUrl(readMapView(), resolvedTheme === "dark", window.innerWidth, window.innerHeight, accessToken));
  }, [accessToken, resolvedTheme]);

  if (!src) {
    return null;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a third-party picture sized by its own URL; nothing for the image optimiser to do.
    <img
      src={src}
      alt=""
      aria-hidden
      // A refused or failed picture leaves the plain page, not a broken-image icon.
      onError={() => setSrc(null)}
      className="map-fade-in pointer-events-none fixed inset-0 -z-10 hidden h-full w-full object-cover md:block"
    />
  );
}
