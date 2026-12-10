/**
 * The name the map's list island and the events list share, so that going
 * from the map to the list the island grows into the page over the map
 * (owner's call, 2026-12-10). The look is in globals.css under list-grow.
 */
export const LIST_TRANSITION = "event-list";

/**
 * The transition type of every filter, quick chip and search on the events
 * page (owner's call, 2026-12-10): the cards still in the results move to
 * their new places, the others fade out, the new ones fade in. The look is in
 * globals.css under feed-update.
 */
export const FEED_UPDATE = "feed-update";

/** The box the events scroll in: the moving cards stay inside it. */
export const FEED_SCROLLER = "feed-scroller";
