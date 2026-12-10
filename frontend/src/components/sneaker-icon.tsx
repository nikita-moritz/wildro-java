import { createLucideIcon } from "lucide-react";

/** The shoe stands on its toe, corner to corner: heel top left, toe bottom right. */
const DIAGONAL = "rotate(45 12 12) translate(12 12) scale(1.1) translate(-12.7 -11.3)";

/**
 * A running shoe for the trail run (owner's call, 2026-12-10: close to a
 * sports app's run icon, drawn here in Lucide's grid and line). Seen from the
 * side and set on the diagonal, with a thick sole and three laces; it takes
 * the same stroke and colour as the other activity icons.
 */
export const SneakerIcon = createLucideIcon("sneaker", [
  ["path", { d: "M4 7.5V17h15a2.5 2.5 0 0 0 2.5-2.5c0-1.6-1-2.6-2.7-3L12.5 9.5 10.2 5.6 7.4 7.4Z", transform: DIAGONAL, key: "shoe" }],
  ["path", { d: "M4 14h17.4", transform: DIAGONAL, key: "sole" }],
  ["path", { d: "M10.4 7.4l-1.5 2.1M12.9 9l-1.5 2.1M15.4 10l-1.4 2", transform: DIAGONAL, key: "laces" }],
]);
