/**
 * List or tiles on the events page (SPEC.md §0.3.2), kept in the visitor's own
 * browser and named in the privacy policy, section 4.
 *
 * The choice travels as an attribute on <html>, so CSS alone switches the cards
 * (the `tiles:` and `scripted:` variants in globals.css, which spell the same
 * attribute): the list is never re-rendered for it, and the script below sets it
 * before the first paint, so a tiles visitor never sees the list flash.
 */
export type FeedView = "list" | "tiles";

/**
 * Every events list, marked data-feed, which scopes the `tiles:` variant to it
 * (globals.css). Tiles fill the row at 18rem or more each: one on a phone, four
 * or five on a laptop.
 */
export const FEED_LIST_CLASS = "flex flex-col gap-3 tiles:grid tiles:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))]";

const KEY = "wildro-feed-view";
const ATTRIBUTE = "data-feed-view";

/**
 * Inline at the top of the locale layout's body: runs once per full page load,
 * before anything is painted. Storage may be off; the page then shows the list.
 */
export const FEED_VIEW_SCRIPT = `(function(){var v="list";try{if(localStorage.getItem("${KEY}")==="tiles")v="tiles"}catch(e){}document.documentElement.setAttribute("${ATTRIBUTE}",v)})()`;

const listeners = new Set<() => void>();

export function subscribeFeedView(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getFeedView(): FeedView {
  return document.documentElement.getAttribute(ATTRIBUTE) === "tiles" ? "tiles" : "list";
}

export function setFeedView(view: FeedView): void {
  document.documentElement.setAttribute(ATTRIBUTE, view);
  try {
    localStorage.setItem(KEY, view);
  } catch {
    // Storage off or full: the choice holds until the next full page load.
  }
  listeners.forEach((listener) => listener());
}

/** The panel and the cards' names exist only for the switch, so no other page transition sees them. */
const CARD_CLASS = "feed-card";
const PANEL_NAME = "feed-panel";

function inSight(element: Element, area: DOMRect): boolean {
  const box = element.getBoundingClientRect();
  return box.bottom > area.top && box.top < area.bottom && box.right > area.left && box.left < area.right;
}

/** The part of the screen the cards show in: the panel's scrolling box, or the window on a phone. */
function sightArea(): DOMRect {
  const scroller = document.querySelector("[data-feed-scroller]");
  const box = scroller?.getBoundingClientRect();
  return box && box.height > 0 && box.height < window.innerHeight ? box : new DOMRect(0, 0, window.innerWidth, window.innerHeight);
}

/**
 * Switching with an animation (owner's call, 2026-12-10): the panel unfolds from
 * its centre to the new width, and every card in sight flies from its place in
 * one view to its place in the other (globals.css, feed-card and feed-panel).
 * Cards in sight in only one of the two views change over with the panel. Without the View Transitions API, or for a
 * visitor who prefers less motion, the view simply changes.
 */
export function switchFeedView(view: FeedView): void {
  if (getFeedView() === view) {
    return;
  }
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setFeedView(view);
    return;
  }
  // Only the cards in sight in both views fly; a trial switch, undone before
  // anything paints, tells which. The rest change over with the panel.
  const all = [...document.querySelectorAll<HTMLElement>("[data-feed] > li")];
  const before = sightArea();
  const seen = all.filter((card) => inSight(card, before));
  const from = getFeedView();
  document.documentElement.setAttribute(ATTRIBUTE, view);
  const after = sightArea();
  const cards = seen.filter((card) => inSight(card, after));
  document.documentElement.setAttribute(ATTRIBUTE, from);
  cards.forEach((card, index) => {
    card.style.setProperty("view-transition-name", `${CARD_CLASS}-${index}`);
    card.style.setProperty("view-transition-class", CARD_CLASS);
  });
  const panel = document.querySelector<HTMLElement>("[data-feed-panel]");
  panel?.style.setProperty("view-transition-name", PANEL_NAME);

  const transition = document.startViewTransition(() => setFeedView(view));
  void transition.finished.finally(() => {
    for (const card of cards) {
      card.style.removeProperty("view-transition-name");
      card.style.removeProperty("view-transition-class");
    }
    panel?.style.removeProperty("view-transition-name");
  });
}
