import { createLucideIcon } from "lucide-react";

/** How the shoe leans into the stride; the two lines behind it stay level. */
const LEAN = "translate(1.2 0) rotate(-22 12 12) scale(.92) translate(1 1.5)";

/**
 * A running shoe in mid-stride for the trail run (owner's call, 2026-12-10:
 * in the spirit of a sports app's run icon, but our own). Drawn here in
 * Lucide's grid and line, so it takes the same stroke and colour as the other
 * activity icons: the shoe with its sole and two laces, tilted forward, and
 * two speed lines behind the heel.
 */
export const SneakerIcon = createLucideIcon("sneaker", [
  ["path", { d: "M4 7.5V17h15a2.5 2.5 0 0 0 2.5-2.5c0-1.6-1-2.6-2.7-3L12.5 9.5 10.2 5.6 7.4 7.4Z", transform: LEAN, key: "shoe" }],
  ["path", { d: "M4 14h17.4", transform: LEAN, key: "sole" }],
  ["path", { d: "M11.2 8.2l-1.6 2.3M13.9 9.9l-1.6 2.3", transform: LEAN, key: "laces" }],
  ["path", { d: "M1.5 15.5h3M2.5 19h3", key: "speed" }],
]);
