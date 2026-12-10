/**
 * Where this tab has been, in its memory only: nothing is written to the device,
 * and a full load starts over. "Back" on an event page returns to the list or
 * the map the visitor came from, the header's sign-in link returns to the page
 * it was pressed on, and the install hint waits until the visitor has moved
 * around the site.
 */
export interface Trail {
  /** The address now, path and query; empty before the first visit is recorded. */
  current: string;
  previous: string | null;
  /** The last event list or map seen, with its filters and page. */
  list: string | null;
  /** How many pages were opened; a new query on the same path is not one. */
  pages: number;
}

export const EMPTY_TRAIL: Trail = { current: "", previous: null, list: null, pages: 0 };

const LIST = /^\/(de|en|ru)\/(events|map)(\?|$)/;

let trail = EMPTY_TRAIL;
const listeners = new Set<() => void>();

export function subscribeTrail(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTrail(): Trail {
  return trail;
}

export function getServerTrail(): Trail {
  return EMPTY_TRAIL;
}

/**
 * `referrer` is this site's address that led to a full load, if any: the map's
 * popups are plain links, and the map they came from must not be forgotten.
 */
export function recordVisit(address: string, referrer: string | null): void {
  if (address === trail.current) {
    return;
  }
  const previous = trail.current || referrer;
  const samePage = trail.current.split("?")[0] === address.split("?")[0];
  trail = {
    current: address,
    previous,
    list: [address, previous].find((each) => each !== null && LIST.test(each)) ?? trail.list,
    pages: trail.pages + (samePage ? 0 : 1),
  };
  listeners.forEach((listener) => listener());
}
