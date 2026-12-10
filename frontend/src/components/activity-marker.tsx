import { ACTIVITY_COLOR, ACTIVITY_ICON } from "@/components/activity";
import { cn } from "@/lib/utils";
import type { ActivityType } from "@/lib/vocabulary";

/**
 * The map's signs, drawn once for the map and for the symbols page
 * (/brand/symbols), so the page always shows what the map shows. The map turns
 * the marker into a picture itself (event-map.tsx, addMarkerImages).
 */

/** A marker's side in CSS pixels. */
export const MARKER_SIZE = 36;

/** The brand green of each theme as hex, for the clusters: the map engine parses colours itself. */
export const CLUSTER_COLOR = { light: { fill: "#1b7f45", text: "#ffffff" }, dark: { fill: "#4ade80", text: "#052e16" } };

/** A round marker in the activity's colour with its icon in white. */
export function ActivityMarker({ type, size = MARKER_SIZE, className }: { type: ActivityType; size?: number; className?: string }) {
  const Icon = ACTIVITY_ICON[type];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={`0 0 ${MARKER_SIZE} ${MARKER_SIZE}`}
      aria-hidden
      className={className}
    >
      <circle cx="18" cy="18" r="15.5" fill={ACTIVITY_COLOR[type]} stroke="#ffffff" strokeWidth="2.5" />
      <g transform="translate(9 9)">
        <Icon size={18} color="#ffffff" strokeWidth={2.25} />
      </g>
    </svg>
  );
}

/** The ring with a dot in the middle of the map, which the list is ordered from. */
export function MapCentreMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative block h-7 w-7", className)}>
      <span className="block h-7 w-7 rounded-full border-2 border-primary bg-primary/10 shadow-[0_0_0_2px_rgb(255_255_255/0.85),0_1px_4px_rgb(0_0_0/0.25)]" />
      <span className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
    </span>
  );
}
