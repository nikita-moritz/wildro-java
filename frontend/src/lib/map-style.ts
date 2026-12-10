/** Mapbox styles of every map on the site, light and dark, written once; the event map also offers the satellite picture. */
export const MAP_STYLE = {
  light: "mapbox://styles/mapbox/outdoors-v12",
  dark: "mapbox://styles/mapbox/dark-v11",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

/**
 * The event map's layers (owner's call, 2026-12-10), in the order a click steps
 * through them: the map in the site's theme, the satellite picture with roads
 * and names, and the relief, the outdoor map with the hills shaded from
 * Mapbox's elevation tiles (components/event-map.tsx, showRelief).
 */
export const MAP_LAYERS = ["standard", "satellite", "relief"] as const;
export type MapLayer = (typeof MAP_LAYERS)[number];

export function styleOf(layer: MapLayer, dark: boolean): string {
  if (layer === "satellite") {
    return MAP_STYLE.satellite;
  }
  return layer === "relief" || !dark ? MAP_STYLE.light : MAP_STYLE.dark;
}

export interface MapView {
  center: [number, number];
  zoom: number;
}

/** Where the map opens before the visitor has moved it: the Aachen region. */
export const DEFAULT_VIEW: MapView = { center: [6.4, 50.55], zoom: 8.5 };

/** The map's last view in this tab, so the map opens where it was left. */
export const MAP_VIEW_KEY = "wildro-map-view";

export function readMapView(): MapView {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(MAP_VIEW_KEY) ?? "null");
    if (Array.isArray(stored?.center) && typeof stored?.zoom === "number") {
      return stored as MapView;
    }
  } catch {
    // Storage blocked or garbled: the default view.
  }
  return DEFAULT_VIEW;
}

export function saveMapView(view: MapView) {
  try {
    window.sessionStorage.setItem(MAP_VIEW_KEY, JSON.stringify(view));
  } catch {
    // Without storage the list just shows the default view behind it.
  }
}
