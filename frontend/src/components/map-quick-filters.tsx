"use client";

import { ChevronDown } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/vocabulary";

/** The radius choices on the map: every 5 km up to 100, a list that scrolls (owner's call, 2026-12-10). */
export const MAP_RADII_KM = Array.from({ length: 20 }, (_, i) => (i + 1) * 5);

export type DatePreset = "today" | "week" | "month";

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

/**
 * Three chips over the map's list: type, date and radius. Type and date write
 * the same address parameters as the full filter panel, so the two never
 * disagree; the radius moves the map instead, because the map already shows what
 * lies in its view: the circle of the chosen radius around the visitor.
 */
export function MapQuickFilters({
  filterQuery,
  onNear,
  t,
}: {
  filterQuery: string;
  /** Show this circle; the map fits its view to it. */
  onNear: (lat: number, lon: number, radiusKm: number) => void;
  t: QuickFilterText;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = new URLSearchParams(filterQuery);
  const types = params.getAll("type");
  const date = presetOf(params.get("from"), params.get("to"));
  const [location, setLocation] = useState<"idle" | "locating" | "denied">("idle");
  const [radius, setRadius] = useState("");

  function go(next: URLSearchParams) {
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function chooseType(value: string) {
    const next = new URLSearchParams(filterQuery);
    next.delete("type");
    if (value) {
      next.append("type", value);
    }
    go(next);
  }

  function chooseDate(value: string) {
    const next = new URLSearchParams(filterQuery);
    next.delete("from");
    next.delete("to");
    if (value) {
      const range = presetRange(value as DatePreset);
      next.set("from", range.from);
      next.set("to", range.to);
    }
    go(next);
  }

  function chooseRadius(value: string) {
    setRadius(value);
    if (!value) {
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
        onNear(position.coords.latitude, position.coords.longitude, Number(value));
      },
      () => {
        setLocation("denied");
        setRadius("");
      },
      { maximumAge: 300_000, timeout: 10_000 },
    );
  }

  return (
    <div className="flex flex-wrap gap-2 px-3 pb-3">
      <Chip label={t.type} active={types.length > 0} value={types.length === 1 ? types[0] : types.length > 1 ? "some" : ""} onChange={chooseType}>
        <option value="">{t.type}</option>
        {types.length > 1 && (
          <option value="some" disabled>
            {t.someTypes.replace("{count}", String(types.length))}
          </option>
        )}
        {ACTIVITY_TYPES.map((type) => (
          <option key={type} value={type}>
            {t.activityLabels[type]}
          </option>
        ))}
      </Chip>
      <Chip label={t.date} active={date !== ""} value={date} onChange={chooseDate}>
        <option value="">{t.date}</option>
        <option value="today">{t.today}</option>
        <option value="week">{t.week}</option>
        <option value="month">{t.month}</option>
        {date === "own" && (
          <option value="own" disabled>
            {t.ownRange}
          </option>
        )}
      </Chip>
      <Chip
        label={location === "locating" ? t.locating : t.radius}
        title={location === "denied" ? t.locationDenied : undefined}
        active={radius !== ""}
        value={radius}
        onChange={chooseRadius}
      >
        <option value="">{location === "locating" ? t.locating : t.radius}</option>
        {MAP_RADII_KM.map((km) => (
          <option key={km} value={String(km)}>
            {km} km
          </option>
        ))}
      </Chip>
      {location === "denied" && (
        <p role="status" className="w-full text-xs text-muted-foreground">
          {t.locationDenied}
        </p>
      )}
    </div>
  );
}

/**
 * A chip that opens a list: a native select, so phones show their own picker
 * and the keyboard works without anything added. The label names the chip for
 * a screen reader; the chosen option is what it shows.
 */
function Chip({
  label,
  title,
  active,
  value,
  onChange,
  children,
}: {
  label: string;
  title?: string;
  active: boolean;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="relative" title={title}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-11 cursor-pointer appearance-none rounded-full border bg-background pr-7 pl-3 text-sm field-sizing-content font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none md:h-9",
          active && "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15",
        )}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 opacity-60" />
    </label>
  );
}
