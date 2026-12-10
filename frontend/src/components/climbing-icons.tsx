import { createLucideIcon } from "lucide-react";

/** A climber on a wall, for climbing (owner's call, 2026-12-10: the trend arrow read as nothing). */
export const ClimberIcon = createLucideIcon("climber", [
  ["path", { d: "M20 2v20", key: "wall" }],
  ["circle", { cx: "12.5", cy: "4.5", r: "2", key: "head" }],
  ["path", { d: "M12 7.5 10 14", key: "body" }],
  ["path", { d: "M12.5 8.5 17 7l1.5-3", key: "arm-up" }],
  ["path", { d: "M11.5 9 8 11l-1 3", key: "arm-down" }],
  ["path", { d: "M10 14l5 1.5 1.5 4", key: "leg-wall" }],
  ["path", { d: "M10 14l-3.5 4 1 3", key: "leg-free" }],
]);

/** The iron ladder of a via ferrata, for Klettersteig (owner's call, 2026-12-10: the anchor read as sailing). */
export const LadderIcon = createLucideIcon("ladder", [
  ["path", { d: "M8 3v18", key: "rail-l" }],
  ["path", { d: "M16 3v18", key: "rail-r" }],
  ["path", { d: "M8 7.5h8", key: "rung-1" }],
  ["path", { d: "M8 12h8", key: "rung-2" }],
  ["path", { d: "M8 16.5h8", key: "rung-3" }],
]);
