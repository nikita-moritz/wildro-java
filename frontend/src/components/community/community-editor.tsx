"use client";

import { useState } from "react";

import { ACTIVITY_ICON } from "@/components/activity";
import { LocationPicker } from "@/components/own/location-picker";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/dictionaries";
import { LOCALES, type Locale } from "@/lib/locales";
import { cn } from "@/lib/utils";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/vocabulary";
import { tip } from "@/lib/tip";

export interface CommunityInitial {
  slug: string;
  name: string;
  description: string;
  area: string;
  locale: Locale;
  links: string[];
  activityTypes: ActivityType[];
  latitude: number | null;
  longitude: number | null;
}

/** What the editor needs besides the community texts: the activities' names and the map picker's. */
export interface CommunityEditorExtras {
  activity: Record<ActivityType, string>;
  pickOnMap: string;
  pickNoWebgl: string;
  /** Null without a Mapbox token: the place is then left as it is. */
  mapboxToken: string | null;
}

const FIELD = "h-11 w-full rounded-lg border bg-background px-3 text-base";
const LABEL = "flex flex-col gap-1.5 text-sm font-medium";

/** Create or edit a community. Every rule is the community service's; a refusal keeps what was typed. */
export function CommunityEditor({
  locale,
  initial,
  t,
  extras,
  managePath,
}: {
  locale: Locale;
  initial: CommunityInitial | null;
  t: Dictionary["community"];
  extras: CommunityEditorExtras;
  /** Where to go after saving, with {slug} filled in. */
  managePath: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activities, setActivities] = useState<ActivityType[]>(initial?.activityTypes ?? []);
  const [place, setPlace] = useState<{ latitude: number; longitude: number } | null>(
    initial?.latitude != null && initial.longitude != null ? { latitude: initial.latitude, longitude: initial.longitude } : null,
  );

  async function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const community = {
      name: value("name"),
      description: value("description"),
      area: value("area"),
      locale: value("locale"),
      links: value("links").split(/\s+/).filter(Boolean),
      activityTypes: activities,
      latitude: place?.latitude ?? null,
      longitude: place?.longitude ?? null,
    };
    setBusy(true);
    setError(null);
    const response = await fetch(initial ? `/api/communities/${encodeURIComponent(initial.slug)}` : "/api/communities", {
      method: initial ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ community }),
    }).catch(() => null);
    const json = (await response?.json().catch(() => null)) as { slug?: string; code?: string } | null;
    if (response?.ok && json?.slug) {
      // A full navigation: the management page reads the session and the fresh community on the server.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`${managePath.replace("{slug}", json.slug)}?done=1`);
      return;
    }
    setBusy(false);
    const code = (json?.code ?? "GENERIC") as keyof typeof t.errors;
    setError(t.errors[code] ?? t.errors.GENERIC);
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(event.currentTarget);
      }}
    >
      <label className={LABEL}>
        {t.fieldName}
        <input name="name" required minLength={2} maxLength={80} defaultValue={initial?.name} className={FIELD} />
      </label>
      <label className={LABEL}>
        {t.fieldArea}
        <input name="area" required minLength={2} maxLength={120} defaultValue={initial?.area} className={FIELD} />
      </label>
      <label className={LABEL}>
        {t.fieldLanguage}
        <select name="locale" defaultValue={initial?.locale ?? locale} className={FIELD}>
          {LOCALES.map((each) => (
            <option key={each} value={each}>
              {each.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">{t.fieldActivities}</legend>
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_TYPES.map((type) => {
            const Icon = ACTIVITY_ICON[type];
            const on = activities.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={on}
                {...tip("groupActivity")}
                onClick={() => setActivities((now) => (on ? now.filter((each) => each !== type) : [...now, type]))}
                className={cn(
                  "flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors pointer-coarse:h-11",
                  on ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {extras.activity[type]}
              </button>
            );
          })}
        </div>
        <span className="text-xs text-muted-foreground">{t.activitiesHint}</span>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">{t.fieldPlace}</legend>
        <span className="text-xs text-muted-foreground">{t.placeHint}</span>
        {place && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="tabular-nums">
              {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
            </span>
            <Button type="button" variant="outline" className="h-10" onClick={() => setPlace(null)} {...tip("groupPlaceClear")}>
              {t.placeClear}
            </Button>
          </div>
        )}
        {extras.mapboxToken && (
          <LocationPicker
            accessToken={extras.mapboxToken}
            latitude={place?.latitude ?? null}
            longitude={place?.longitude ?? null}
            onPick={(latitude, longitude) => setPlace({ latitude, longitude })}
            label={extras.pickOnMap}
            unsupported={extras.pickNoWebgl}
          />
        )}
      </fieldset>
      <label className={LABEL}>
        {t.fieldDescription}
        <textarea name="description" required maxLength={5000} rows={6} defaultValue={initial?.description} className="w-full rounded-lg border bg-background px-3 py-2 text-base" />
      </label>
      <label className={LABEL}>
        {t.fieldLinks}
        <textarea name="links" rows={3} defaultValue={initial?.links.join("\n")} className="w-full rounded-lg border bg-background px-3 py-2 text-base" />
        <span className="text-xs font-normal text-muted-foreground">{t.linksHint}</span>
      </label>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="h-11 self-start" disabled={busy} {...tip(initial ? "saveChanges" : "groupCreate")}>
        {initial ? t.save : t.create}
      </Button>
    </form>
  );
}
