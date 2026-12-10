/** Mapbox styles of every map on the site, light and dark, written once. */
export const MAP_STYLE = { light: "mapbox://styles/mapbox/outdoors-v12", dark: "mapbox://styles/mapbox/dark-v11" } as const;

export interface MapView {
  center: [number, number];
  zoom: number;
}

/** Where the map opens before the visitor has moved it: the Aachen region. */
export const DEFAULT_VIEW: MapView = { center: [6.4, 50.55], zoom: 8.5 };

/** The map's last view in this tab, so the events list can show the same map behind it. */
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

/** The Static Images API serves at most this many pixels a side (before @2x). */
const STATIC_MAX = 1280;

/**
 * A still picture of the map at this view, filling a screen of this size: the
 * largest image the API serves, zoomed out by as much as it will be scaled up,
 * so it covers the same ground the live map did.
 */
export function staticMapUrl(view: MapView, dark: boolean, width: number, height: number, token: string): string {
  const w = Math.min(STATIC_MAX, Math.round(width));
  const h = Math.min(STATIC_MAX, Math.round(height));
  const scale = Math.max(width / w, height / h);
  const zoom = Math.max(0, view.zoom - Math.log2(scale)).toFixed(2);
  const style = (dark ? MAP_STYLE.dark : MAP_STYLE.light).replace("mapbox://styles/", "");
  const [lon, lat] = view.center.map((n) => n.toFixed(4));
  return `https://api.mapbox.com/styles/v1/${style}/static/${lon},${lat},${zoom},0/${w}x${h}@2x?access_token=${token}`;
}
