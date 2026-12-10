/** Mapbox styles of every map on the site, light and dark, written once. */
export const MAP_STYLE = { light: "mapbox://styles/mapbox/outdoors-v12", dark: "mapbox://styles/mapbox/dark-v11" } as const;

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
