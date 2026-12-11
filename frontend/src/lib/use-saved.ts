"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Which events the visitor saved, asked once per page load and shared by every
 * bookmark on it. `undefined` while asking, `null` for a guest (or when the
 * service did not answer), else the set of slugs.
 */
type Saved = Set<string> | null | undefined;

let saved: Saved;
let asking: Promise<void> | null = null;
const listeners = new Set<() => void>();

function publish(next: Saved) {
  saved = next;
  listeners.forEach((listener) => listener());
}

function ask() {
  asking ??= fetch("/api/saved", { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : { slugs: null }))
    .then((json: { slugs: string[] | null }) => publish(json.slugs ? new Set(json.slugs) : null))
    .catch(() => publish(null));
  return asking;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSaved(): Saved {
  useEffect(() => {
    void ask();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => saved,
    () => undefined,
  );
}

/**
 * Saves or forgets one event, showing the change at once and taking it back if
 * the service refuses. Answers false when the visitor turned out to be a guest.
 */
export async function toggleSaved(slug: string, on: boolean): Promise<boolean> {
  const before = saved;
  if (before) {
    const next = new Set(before);
    if (on) {
      next.add(slug);
    } else {
      next.delete(slug);
    }
    publish(next);
  }
  const response = await fetch(`/api/saved/${encodeURIComponent(slug)}`, { method: on ? "PUT" : "DELETE" }).catch(() => null);
  if (response?.status === 401) {
    publish(null);
    return false;
  }
  if (!response?.ok) {
    publish(before);
  }
  return true;
}
