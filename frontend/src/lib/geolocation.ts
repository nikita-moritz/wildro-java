import { roundCoordinate } from "@/lib/feed-filter";

export interface Position {
  lat: number;
  lon: number;
}

/**
 * The visitor's position, rounded; null when the browser has none or refuses.
 * Called only after the visitor pressed "near me" (SPEC.md §0.4).
 */
export function askPosition(): Promise<Position | null> {
  if (!("geolocation" in navigator)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ lat: roundCoordinate(position.coords.latitude), lon: roundCoordinate(position.coords.longitude) }),
      () => resolve(null),
      { maximumAge: 600_000, timeout: 10_000 },
    );
  });
}
