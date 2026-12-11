"use client";

import { Check, ChevronDown } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { MAX_RADIUS_KM, RADIUS_STEP_KM } from "@/lib/feed-filter";
import { tip, type TipKey } from "@/lib/tip";
import { cn } from "@/lib/utils";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/vocabulary";
import { FEED_UPDATE } from "@/lib/list-transition";

/** The radius wheel: every 5 km (owner's call, 2026-12-10), up to the service's limit. */
const RADII = Array.from({ length: MAX_RADIUS_KM / RADIUS_STEP_KM }, (_, i) => (i + 1) * RADIUS_STEP_KM);
/** Where "around me" starts when nothing has set a radius yet. */
export const DEFAULT_RADIUS_KM = 25;
/** Hover opens a menu; leaving it closes after this, so the pointer can cross the gap. */
const CLOSE_MS = 180;

export type DatePreset = "today" | "week" | "month";
type Menu = "type" | "date" | "radius";

export interface QuickFilterText {
  type: string;
  /** Carries {count}: several types chosen in the full panel. */
  someTypes: string;
  date: string;
  today: string;
  week: string;
  month: string;
  /** A range chosen in the full panel that is none of the three. */
  ownRange: string;
  radius: string;
  /** The chevron's name for a screen reader: opens the chip's choices. */
  options: string;
  locating: string;
  locationDenied: string;
  activityLabels: Record<ActivityType, string>;
}

/** A calendar day in the visitor's own time zone, as the filter writes it. */
function day(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today, today to Sunday, today to the end of the month. */
function presetRange(preset: DatePreset, now = new Date()): { from: string; to: string } {
  const end = new Date(now);
  if (preset === "week") {
    end.setDate(now.getDate() + ((7 - now.getDay()) % 7));
  } else if (preset === "month") {
    end.setMonth(now.getMonth() + 1, 0);
  }
  return { from: day(now), to: day(end) };
}

function presetOf(from: string | null, to: string | null): DatePreset | "" | "own" {
  if (!from && !to) {
    return "";
  }
  for (const preset of ["today", "week", "month"] as const) {
    const range = presetRange(preset);
    if (range.from === from && range.to === to) {
      return preset;
    }
  }
  return "own";
}

/** The wheel's value for a radius the map shows: the nearest step, within the wheel. */
function onWheelScale(km: number): number {
  return Math.min(MAX_RADIUS_KM, Math.max(RADIUS_STEP_KM, Math.round(km / RADIUS_STEP_KM) * RADIUS_STEP_KM));
}

/**
 * What the radius chip works on. On the map it is the map's own view; in the
 * list it is the "near me" filter in the address.
 */
export interface QuickRadius {
  /** The radius the wheel shows, in km; null while there is none yet. */
  value: number | null;
  /** Whether "around me" is on. */
  active: boolean;
  /** The wheel turned to this radius. */
  onRadius: (km: number) => void;
  /** Around the visitor, found at this place, at this radius. */
  onAround: (lat: number, lon: number, km: number) => void;
  /** "Around me" off. */
  onBack: () => void;
}

/**
 * Three chips: type, date and radius. A click on a chip switches it on and
 * off; hovering it, or its chevron on a phone, opens its choices. Type and date
 * write the same address parameters as the full filter panel, so the two never
 * disagree. The radius wheel and the chip act on {@link QuickRadius}.
 */
export function QuickFilters({
  action,
  filterQuery,
  radius,
  t,
  dates = true,
  className,
}: {
  /** Where a new filter goes; the page path when not given. A list starts again at its first page. */
  action?: string;
  filterQuery: string;
  radius: QuickRadius;
  /** The date chip; groups have no dates and leave it out. */
  dates?: boolean;
  t: QuickFilterText;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const base = action ?? pathname;
  const params = new URLSearchParams(filterQuery);
  const types = params.getAll("type");
  const date = presetOf(params.get("from"), params.get("to"));
  const [lastType, setLastType] = useState<string | null>(null);
  const [lastDate, setLastDate] = useState<DatePreset | null>(null);
  const [location, setLocation] = useState<"idle" | "locating" | "denied">("idle");
  const [menu, setMenu] = useState<Menu | null>(null);
  const closing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const km = radius.value === null ? null : onWheelScale(radius.value);
  const around = radius.active;

  useEffect(() => () => clearTimeout(closing.current), []);

  function go(next: URLSearchParams) {
    const query = next.toString();
    router.replace(query ? `${base}?${query}` : base, { scroll: false, transitionTypes: [FEED_UPDATE] });
  }

  function setType(value: string | null) {
    const next = new URLSearchParams(filterQuery);
    next.delete("type");
    if (value) {
      next.append("type", value);
      setLastType(value);
    }
    go(next);
  }

  function setDate(value: DatePreset | null) {
    const next = new URLSearchParams(filterQuery);
    next.delete("from");
    next.delete("to");
    if (value) {
      const range = presetRange(value);
      next.set("from", range.from);
      next.set("to", range.to);
      setLastDate(value);
    }
    go(next);
  }

  /** On with the last choice; the first time there is none, so the choices open. */
  function toggleType() {
    if (types.length > 0) {
      setType(null);
    } else if (lastType) {
      setType(lastType);
    } else {
      setMenu("type");
    }
  }

  function toggleDate() {
    if (date !== "") {
      setDate(null);
    } else if (lastDate) {
      setDate(lastDate);
    } else {
      setMenu("date");
    }
  }

  /** On: the map around the visitor at the radius it shows now. Off: the view before. */
  function toggleAround() {
    if (around) {
      radius.onBack();
      return;
    }
    if (!("geolocation" in navigator)) {
      setLocation("denied");
      return;
    }
    setLocation("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation("idle");
        radius.onAround(position.coords.latitude, position.coords.longitude, km ?? DEFAULT_RADIUS_KM);
      },
      () => setLocation("denied"),
      { maximumAge: 300_000, timeout: 10_000 },
    );
  }

  function hover(which: Menu | null) {
    clearTimeout(closing.current);
    if (which) {
      setMenu(which);
    } else {
      closing.current = setTimeout(() => setMenu(null), CLOSE_MS);
    }
  }

  const typeLabel =
    types.length === 1
      ? t.activityLabels[types[0] as ActivityType] ?? t.type
      : types.length > 1
        ? t.someTypes.replace("{count}", String(types.length))
        : t.type;
  const dateLabel = date === "" ? t.date : date === "own" ? t.ownRange : t[date];
  const radiusLabel = location === "locating" ? t.locating : around && km !== null ? `${km} km` : t.radius;

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <QuickChip
        tip="chipType"
        name={t.type}
        label={typeLabel}
        active={types.length > 0}
        onToggle={toggleType}
        open={menu === "type"}
        onOpenChange={(open) => setMenu(open ? "type" : null)}
        onHover={(inside) => hover(inside ? "type" : null)}
        options={t.options}
      >
        {ACTIVITY_TYPES.map((type) => (
          <MenuItem key={type} chosen={types.length === 1 && types[0] === type} onClick={() => (setType(type), setMenu(null))}>
            {t.activityLabels[type]}
          </MenuItem>
        ))}
      </QuickChip>
      {dates && (
        <QuickChip
          tip="chipDate"
          name={t.date}
          label={dateLabel}
          active={date !== ""}
          onToggle={toggleDate}
          open={menu === "date"}
          onOpenChange={(open) => setMenu(open ? "date" : null)}
          onHover={(inside) => hover(inside ? "date" : null)}
          options={t.options}
        >
          {(["today", "week", "month"] as const).map((preset) => (
            <MenuItem key={preset} chosen={date === preset} onClick={() => (setDate(preset), setMenu(null))}>
              {t[preset]}
            </MenuItem>
          ))}
        </QuickChip>
      )}
      <QuickChip
        tip="chipRadius"
        name={t.radius}
        label={radiusLabel}
        active={around}
        onToggle={toggleAround}
        open={menu === "radius" && km !== null}
        onOpenChange={(open) => setMenu(open ? "radius" : null)}
        onHover={(inside) => hover(inside ? "radius" : null)}
        options={t.options}
        title={location === "denied" ? t.locationDenied : undefined}
        narrow
      >
        {km !== null && <RadiusWheel label={t.radius} value={km} onChange={radius.onRadius} />}
      </QuickChip>
      {location === "denied" && (
        <p role="status" className="w-full text-xs text-muted-foreground">
          {t.locationDenied}
        </p>
      )}
    </div>
  );
}

const CHIP_HALF =
  "h-11 cursor-pointer text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset md:h-9";
const ACTIVE = "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15";

/**
 * One chip in two halves: the label switches the filter, the chevron opens the
 * choices. With a mouse, hovering anywhere on the chip opens them too; a phone
 * has no hover, so there the chevron is the way in.
 */
function QuickChip({
  name,
  label,
  active,
  onToggle,
  open,
  onOpenChange,
  onHover,
  options,
  title,
  narrow,
  tip: tipKey,
  children,
}: {
  name: string;
  label: string;
  active: boolean;
  onToggle: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onHover: (inside: boolean) => void;
  options: string;
  title?: string;
  narrow?: boolean;
  tip: TipKey;
  children: React.ReactNode;
}) {
  const pointer = useRef("");
  // The press outside the open menu closes it before the click lands; the click then must not reopen it.
  const wasOpen = useRef(open);
  const mouse = (handler: () => void) => (event: React.PointerEvent) => {
    if (event.pointerType === "mouse") {
      handler();
    }
  };
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>
        <div
          title={title}
          onPointerEnter={mouse(() => onHover(true))}
          onPointerLeave={mouse(() => onHover(false))}
          className={cn("flex overflow-hidden rounded-full border bg-background transition-colors hover:bg-muted", active && ACTIVE)}
        >
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={active}
            aria-label={active ? `${name}: ${label}` : name}
            {...tip(tipKey)}
            className={cn(CHIP_HALF, "pr-1 pl-3")}
          >
            {label}
          </button>
          {/* Not the popover's own trigger: that would close on the click after a hover opened it. */}
          <button
            type="button"
            aria-label={`${name}, ${options}`}
            aria-expanded={open}
            {...tip("chipOptions")}
            onPointerDown={(event) => {
              pointer.current = event.pointerType;
              wasOpen.current = open;
            }}
            onClick={() => {
              // A key press has no pointer before it, and nothing closed the menu on its way.
              const by = pointer.current;
              pointer.current = "";
              onOpenChange(by === "mouse" || !(by ? wasOpen.current : open));
            }}
            className={cn(CHIP_HALF, "flex w-9 items-center justify-center md:w-7")}
          >
            <ChevronDown className={cn("h-3.5 w-3.5 opacity-60 transition-transform", open && "rotate-180")} />
          </button>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onPointerEnter={mouse(() => onHover(true))}
        onPointerLeave={mouse(() => onHover(false))}
        className={cn("gap-0.5 p-1", narrow ? "w-32" : "w-52")}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

function MenuItem({ chosen, onClick, children }: { chosen: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={chosen}
      className={cn(
        "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 text-left text-sm transition-colors hover:bg-muted md:h-8",
        chosen && "font-medium text-primary",
      )}
    >
      {children}
      {chosen && <Check className="h-3.5 w-3.5" />}
    </button>
  );
}

const ROW = 32;
/** A mouse wheel's notch is one step; a trackpad's many small deltas add up to one per this much. */
const WHEEL_PER_STEP = 40;
const NOTCH = 50;

/**
 * A wheel of radii set to the one the map shows. The mouse wheel or a finger
 * dragging it turns it one step at a time, arrow keys too; each step zooms the map.
 */
function RadiusWheel({ label, value, onChange }: { label: string; value: number; onChange: (km: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Held here while turning, so fast scrolling does not wait for the map to settle.
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  const turning = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!turning.current) {
      current.current = value;
      setShown(value);
    }
  }, [value]);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const change = useRef((steps: number) => {
    const index = RADII.indexOf(current.current);
    const next = RADII[Math.min(RADII.length - 1, Math.max(0, index + steps))];
    if (next === current.current) {
      return;
    }
    current.current = next;
    setShown(next);
    onChangeRef.current(next);
    clearTimeout(turning.current);
    turning.current = setTimeout(() => (turning.current = undefined), 600);
  });

  // React's wheel listener is passive; the page must not scroll under the wheel.
  useEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    let travelled = 0;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const delta = event.deltaMode === 1 ? event.deltaY * ROW : event.deltaY;
      if (Math.abs(delta) >= NOTCH) {
        travelled = 0;
        change.current(Math.sign(delta));
        return;
      }
      travelled += delta;
      const steps = Math.trunc(travelled / WHEEL_PER_STEP);
      if (steps !== 0) {
        travelled -= steps * WHEEL_PER_STEP;
        change.current(steps);
      }
    }
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  const drag = useRef<{ y: number } | null>(null);
  const index = RADII.indexOf(shown);

  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={RADII[0]}
      aria-valuemax={MAX_RADIUS_KM}
      aria-valuenow={shown}
      aria-valuetext={`${shown} km`}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          event.preventDefault();
          change.current(1);
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          change.current(-1);
        }
      }}
      onPointerDown={(event) => {
        drag.current = { y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!drag.current) {
          return;
        }
        // Dragging up brings the larger radii below into the middle, as on a phone's wheel.
        const steps = Math.trunc((drag.current.y - event.clientY) / ROW);
        if (steps !== 0) {
          drag.current.y -= steps * ROW;
          change.current(steps);
        }
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      className="relative h-40 cursor-ns-resize touch-none overflow-hidden rounded-md select-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <div className="pointer-events-none absolute inset-x-1 top-1/2 h-8 -translate-y-1/2 rounded-md bg-muted" />
      <ul
        aria-hidden
        className="relative transition-transform duration-150 ease-out"
        style={{ transform: `translateY(${(2 - index) * ROW + (160 - 5 * ROW) / 2}px)` }}
      >
        {RADII.map((km, i) => {
          const distance = Math.abs(i - index);
          return (
            <li
              key={km}
              className={cn(
                "flex h-8 items-center justify-center text-sm tabular-nums transition-opacity",
                distance === 0 ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
              style={{ opacity: distance === 0 ? 1 : distance === 1 ? 0.7 : distance === 2 ? 0.4 : 0 }}
            >
              {km} km
            </li>
          );
        })}
      </ul>
    </div>
  );
}
