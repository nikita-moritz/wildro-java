"use client";

import { Layers } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { MapControlsText } from "@/lib/dictionaries/types";
import { MAP_LAYERS, type MapLayer } from "@/lib/map-style";
import { cn } from "@/lib/utils";

/** How long the pointer may be off the button and the panel before the panel closes. */
const CLOSE_MS = 180;

/** Small pictures of the same stretch of the Moselle in each layer (public/map-layers, from Mapbox's static images). */
function previewOf(layer: MapLayer, dark: boolean): string {
  return layer === "standard" ? `/map-layers/map-${dark ? "dark" : "light"}.webp` : `/map-layers/${layer}.webp`;
}

/**
 * The map's layer button (owner's call, 2026-12-10), over the location and
 * zoom buttons. Its face is a picture of the layer a click switches to; under
 * a resting mouse the three layers open beside it to pick from. A click steps
 * to the next one, as the header's language and theme buttons do. A finger or
 * the keyboard opens the three instead, since there is no hover to show them.
 */
export function MapLayerSwitch({
  layer,
  dark,
  onChange,
  t,
}: {
  layer: MapLayer;
  dark: boolean;
  onChange: (layer: MapLayer) => void;
  t: MapControlsText;
}) {
  const [open, setOpen] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pressedWith = useRef("keyboard");
  const box = useRef<HTMLDivElement>(null);
  const next = MAP_LAYERS[(MAP_LAYERS.indexOf(layer) + 1) % MAP_LAYERS.length];

  useEffect(() => () => clearTimeout(closing.current), []);

  function enter(event: React.PointerEvent) {
    if (event.pointerType === "mouse") {
      clearTimeout(closing.current);
      setOpen(true);
    }
  }

  function leave(event: React.PointerEvent) {
    if (event.pointerType === "mouse") {
      clearTimeout(closing.current);
      closing.current = setTimeout(() => setOpen(false), CLOSE_MS);
    }
  }

  return (
    <div
      ref={box}
      className="relative"
      onPointerEnter={enter}
      onPointerLeave={leave}
      onBlur={(event) => {
        if (!box.current?.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-label={t.layers}
        aria-expanded={open}
        title={t[next]}
        onPointerDown={(event) => (pressedWith.current = event.pointerType)}
        onKeyDown={() => (pressedWith.current = "keyboard")}
        onClick={() => (pressedWith.current === "mouse" ? onChange(next) : setOpen((now) => !now))}
        className="map-layer-button group relative block h-12 w-12 cursor-pointer overflow-hidden rounded-xl border-2 border-white bg-muted shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed 48px picture, nothing for the image optimiser to do */}
        <img src={previewOf(next, dark)} alt="" width={48} height={48} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" />
        <span className="absolute right-1 bottom-1 flex h-5 w-5 items-center justify-center rounded-md bg-white/90 text-neutral-700 shadow-sm">
          <Layers aria-hidden className="h-3 w-3" />
        </span>
      </button>

      {open && (
        <div
          role="group"
          aria-label={t.layers}
          className="absolute right-full bottom-0 mr-2 flex gap-1 rounded-2xl border bg-card/95 p-1.5 shadow-xl backdrop-blur"
        >
          {MAP_LAYERS.map((each) => {
            const chosen = each === layer;
            return (
              <button
                key={each}
                type="button"
                aria-pressed={chosen}
                onClick={() => onChange(each)}
                className="flex w-[4.5rem] cursor-pointer flex-col items-center gap-1 rounded-xl p-1.5 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed 56px picture */}
                <img
                  src={previewOf(each, dark)}
                  alt=""
                  width={56}
                  height={56}
                  className={cn(
                    "h-14 w-14 rounded-lg object-cover ring-offset-2 ring-offset-card transition-shadow",
                    chosen ? "ring-2 ring-primary" : "ring-1 ring-border",
                  )}
                />
                <span className={cn("text-xs", chosen ? "font-medium text-primary" : "text-muted-foreground")}>{t[each]}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
