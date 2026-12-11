"use client";

import "mapbox-gl/dist/mapbox-gl.css";

import {
  GeolocateControl,
  Map as MapboxMap,
  NavigationControl,
  Popup,
  type GeoJSONSource,
  type IControl,
  type LngLatLike,
} from "mapbox-gl";
import { ChevronUp, Clock, MapPin, Search } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { ViewTransition, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { renderToStaticMarkup } from "react-dom/server";

import { ACTIVITY_COLOR, ACTIVITY_ICON } from "@/components/activity";
import { ActivityMarker, CLUSTER_COLOR, MARKER_SIZE } from "@/components/activity-marker";
import { MapLayerSwitch } from "@/components/map-layer-switch";
import { defaultCover } from "@/lib/covers";
import type { PointsPage } from "@/lib/events-api";
import { DateLeaf } from "@/components/date-leaf";
import { formatShortDate, formatTime, formatTimeSpan } from "@/lib/format";
import type { MapControlsText } from "@/lib/dictionaries/types";
import { DEFAULT_VIEW, readMapView, saveMapView, styleOf, type MapLayer, type MapView } from "@/lib/map-style";
import { webglSupported } from "@/lib/webgl";
import type { Locale } from "@/lib/locales";
import { QuickFilters, type QuickFilterText } from "@/components/quick-filters";
import { PriceBadge } from "@/components/price-badge";
import { LIST_TRANSITION } from "@/lib/list-transition";
import { tip } from "@/lib/tip";
import { cn } from "@/lib/utils";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/vocabulary";

/**
 * The map as a way to find an event: markers coloured by activity, clusters
 * with a count where markers would pile up, and beside it the list of what the
 * visible rectangle holds.
 *
 * The basemap is Mapbox's, owner's call on 2026-10-06: the visitor's browser
 * fetches the style, tiles and fonts from Mapbox and sends it usage events.
 * That is why this component is only ever mounted behind MapConsent, and why
 * the privacy policy has a section for it. Mapbox bills per initialisation of
 * a Map object, so nothing here creates one more often than it has to.
 */
export interface MapText {
  quick: QuickFilterText;
  emptyView: string;
  tooMany: string;
  openEvent: string;
  /** Carries {count}. */
  inView: string;
  listLabel: string;
  search: string;
  noMatch: string;
  activityLabels: Record<ActivityType, string>;
  priceLabels: { free: string; paid: string };
  /** Shown in place of the map when the browser has no WebGL. */
  noWebgl: string;
  noWebglLink: string;
  controls: MapControlsText;
  /** Joins a start and an end time: "11:00 bis 15:30". */
  until: string;
}

/** A place among the map's own buttons for a React control (MapLayerSwitch), rendered into it through a portal. */
class ControlSlot implements IControl {
  readonly box = document.createElement("div");

  constructor() {
    this.box.className = "mapboxgl-ctrl";
  }

  onAdd() {
    return this.box;
  }

  onRemove() {
    this.box.remove();
  }
}

const RELIEF_SOURCE = "relief-dem";
const RELIEF_LAYER = "relief-shade";

/**
 * The relief layer: the hills shaded from Mapbox's elevation tiles, under the
 * roads and names, so the outdoor map shows where it climbs.
 */
function showRelief(map: MapboxMap, on: boolean) {
  if (!on) {
    if (map.getLayer(RELIEF_LAYER)) {
      map.removeLayer(RELIEF_LAYER);
    }
    return;
  }
  if (map.getLayer(RELIEF_LAYER)) {
    return;
  }
  if (!map.getSource(RELIEF_SOURCE)) {
    map.addSource(RELIEF_SOURCE, { type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14 });
  }
  const before = map.getLayer("road-minor") ? "road-minor" : map.getStyle()?.layers.find((each) => each.type === "symbol")?.id;
  map.addLayer(
    {
      id: RELIEF_LAYER,
      type: "hillshade",
      source: RELIEF_SOURCE,
      paint: {
        "hillshade-exaggeration": 0.9,
        "hillshade-shadow-color": "#2f3a2c",
        "hillshade-highlight-color": "#ffffff",
        "hillshade-accent-color": "#4a5a43",
      },
    },
    before,
  );
}

/** Kilometres between two points, flat-earth: plenty for ordering what one screen holds. */
function kmBetween(a: [number, number], b: { longitude: number; latitude: number }): number {
  const dLat = b.latitude - a[1];
  const dLon = (b.longitude - a[0]) * Math.cos((a[1] * Math.PI) / 180);
  return Math.hypot(dLat, dLon) * KM_PER_DEGREE;
}

type Point = PointsPage["items"][number];
type Status = "loading" | "ready" | "empty" | "truncated" | "error";

/** The Aachen region, where the first sources are, as the working version starts. */

/** What the list asks for when there is no map to say what is in view: about one screen around the default view. */
const FALLBACK_BOUNDS = { south: 49.8, west: 5.2, north: 51.3, east: 7.6 };

/** Pans come in bursts; ask once the map has settled. */
const DEBOUNCE_MS = 250;

/** Above this zoom nothing is clustered any more, so every marker can be reached. */
const CLUSTER_MAX_ZOOM = 13;

const SOURCE = "events";

/** A round marker in the activity's colour with its icon in white, drawn once per activity (activity-marker.tsx). */
async function addMarkerImages(map: MapboxMap) {
  await Promise.all(
    ACTIVITY_TYPES.map(async (type) => {
      const svg = renderToStaticMarkup(<ActivityMarker type={type} size={MARKER_SIZE * 2} />);
      const image = new Image(MARKER_SIZE * 2, MARKER_SIZE * 2);
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await image.decode();
      if (!map.hasImage(`activity-${type}`)) {
        map.addImage(`activity-${type}`, image, { pixelRatio: 2 });
      }
    }),
  );
}

function addEventLayers(map: MapboxMap, dark: boolean) {
  const brand = dark ? CLUSTER_COLOR.dark : CLUSTER_COLOR.light;
  map.addSource(SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
    cluster: true,
    clusterRadius: 46,
    clusterMaxZoom: CLUSTER_MAX_ZOOM,
  });
  map.addLayer({
    id: "clusters",
    type: "circle",
    source: SOURCE,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": brand.fill,
      "circle-radius": ["step", ["get", "point_count"], 18, 5, 22, 20, 27],
      "circle-stroke-color": brand.fill,
      "circle-stroke-opacity": 0.25,
      "circle-stroke-width": 6,
    },
  });
  map.addLayer({
    id: "cluster-count",
    type: "symbol",
    source: SOURCE,
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-font": ["DIN Pro Medium", "Arial Unicode MS Bold"],
      "text-size": 14,
      "text-allow-overlap": true,
    },
    paint: { "text-color": brand.text },
  });
  // The ring behind the marker whose row in the list is under the pointer.
  map.addLayer({
    id: "point-halo",
    type: "circle",
    source: SOURCE,
    filter: ["==", ["get", "slug"], ""],
    paint: { "circle-radius": 25, "circle-color": brand.fill, "circle-opacity": 0.3 },
  });
  map.addLayer({
    id: "points",
    type: "symbol",
    source: SOURCE,
    filter: ["!", ["has", "point_count"]],
    layout: {
      "icon-image": ["concat", "activity-", ["get", "activityType"]],
      "icon-allow-overlap": true,
    },
  });
}

function toFeatures(points: Point[]): GeoJSON.FeatureCollection<GeoJSON.Point, Point> {
  return {
    type: "FeatureCollection",
    features: points.map((point) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [point.longitude, point.latitude] },
      properties: point,
    })),
  };
}

const samePlace = (a: Point, b: Point) =>
  a.latitude.toFixed(5) === b.latitude.toFixed(5) && a.longitude.toFixed(5) === b.longitude.toFixed(5);

const bySoonest = (a: Point, b: Point) => a.startsAt.localeCompare(b.startsAt);

const KM_PER_DEGREE = 111.32;

/** The largest circle round the centre that the map shows whole: half its shorter side, in km. */
function radiusOf(map: MapboxMap): number | null {
  const bounds = map.getBounds();
  if (!bounds) {
    return null;
  }
  const lat = map.getCenter().lat;
  const northSouth = ((bounds.getNorth() - bounds.getSouth()) / 2) * KM_PER_DEGREE;
  const eastWest = ((bounds.getEast() - bounds.getWest()) / 2) * KM_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
  return Math.min(northSouth, eastWest);
}

export default function EventMap({
  locale,
  filterQuery,
  eventHref,
  feedHref,
  accessToken,
  t,
  filters,
  showList = true,
  focus,
}: {
  locale: Locale;
  filterQuery: string;
  /** Where a marker leads, with {slug} as the placeholder; built from routes.ts on the server. */
  eventHref: string;
  /** The event feed, offered where the map cannot be shown. */
  feedHref: string;
  /** Mapbox's public token, restricted to this site's addresses in the Mapbox account. */
  accessToken: string;
  t: MapText;
  /** The filter panel, opened inside the list island. */
  filters?: React.ReactNode;
  /** The list island; off behind the events list, where the map is only the backdrop. */
  showList?: boolean;
  /**
   * Behind a list: the place and radius of its "near" filter, which the map then
   * shows as the map page's wheel does (owner's call, 2026-12-11); null without
   * one. Left out on the map page, whose radius is the map's own.
   */
  focus?: { lat: number; lon: number; radiusKm: number } | null;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  // Survives the rebuild a theme change causes, so the visitor stays where they were.
  // The tab's last view: the map opens where it was left, on the map page or behind the list.
  const view = useRef<MapView>(DEFAULT_VIEW);
  useEffect(() => {
    view.current = readMapView();
  }, []);
  const [points, setPoints] = useState<Point[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [hovered, setHovered] = useState<string | null>(null);
  // Mobile only: the list starts as a bar under the map so the map gets the screen.
  const [listOpen, setListOpen] = useState(false);
  const [query, setQuery] = useState("");
  // The radius of the circle the map shows; the quick filter's wheel starts from it.
  const [viewRadius, setViewRadius] = useState<number | null>(null);
  // The view before "around me", to go back to when the chip is switched off.
  const before = useRef<{ center: [number, number]; zoom: number } | null>(null);
  const [around, setAround] = useState(false);
  // The view before a list's "near" filter moved the map, to go back to when the filter goes.
  const beforeFocus = useRef<MapView | null>(null);
  // The map has loaded and can be moved; false again while a theme change rebuilds it.
  const [ready, setReady] = useState(false);
  // The filter is read at each load rather than rebuilding the map with it:
  // a rebuild blinks and is one more billed Mapbox load.
  const filterRef = useRef(filterQuery);
  const reloadRef = useRef<(() => void) | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // No WebGL, or the engine failed to start: the list carries on without the map.
  const [mapFailed, setMapFailed] = useState(false);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  // Kept while the map lives (it stays across the map and the events page), not stored.
  const [layer, setLayer] = useState<MapLayer>("standard");
  const layerRef = useRef(layer);
  // The map's own corner the layer switch is rendered into; null until the map is there.
  const [layerSlot, setLayerSlot] = useState<HTMLElement | null>(null);
  const appliedStyle = useRef<string | null>(null);
  // The map's centre at its last rest: the mark in the middle shows it, and the list is ordered by the distance from it.
  const [center, setCenter] = useState<[number, number]>(DEFAULT_VIEW.center);

  const hrefOf = (slug: string) => eventHref.replace("{slug}", encodeURIComponent(slug));

  /** The list without a map: the default view's surroundings stand in for what is in view. */
  function listWithoutMap() {
    const controller = new AbortController();
    async function load(refresh = false) {
      if (refresh) {
        setRefreshing(true);
      }
      const params = new URLSearchParams(filterRef.current);
      params.set("locale", locale);
      params.set("south", String(FALLBACK_BOUNDS.south));
      params.set("west", String(FALLBACK_BOUNDS.west));
      params.set("north", String(FALLBACK_BOUNDS.north));
      params.set("east", String(FALLBACK_BOUNDS.east));
      try {
        const response = await fetch(`/api/points?${params}`, { signal: controller.signal });
        if (!response.ok) {
          setStatus("error");
        } else {
          const page: PointsPage = await response.json();
          setPoints(page.items);
          setStatus(page.items.length === 0 ? "empty" : page.truncated ? "truncated" : "ready");
        }
        setRefreshing(false);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setStatus("error");
          setRefreshing(false);
        }
      }
    }
    reloadRef.current = () => load(true);
    void load();
    return () => {
      controller.abort();
      reloadRef.current = null;
    };
  }

  useEffect(() => {
    if (!container.current) {
      return;
    }
    const element = container.current;
    const createMap = () =>
      new MapboxMap({
      container: element,
      accessToken,
      style: styleOf(layerRef.current, dark),
      language: locale,
      locale: {
        "NavigationControl.ZoomIn": t.controls.zoomIn,
        "NavigationControl.ZoomOut": t.controls.zoomOut,
        "GeolocateControl.FindMyLocation": t.controls.locate,
        "GeolocateControl.LocationNotAvailable": t.controls.locateUnavailable,
      },
      // The globe is the default; at the zooms an event search happens on it only costs frames.
      projection: "mercator",
      center: view.current.center,
      zoom: view.current.zoom,
      minZoom: 4,
      maxZoom: 17,
      // The list island covers the bottom-left corner, where the logo sits by default.
      logoPosition: "bottom-right",
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      });

    // The engine can refuse to start although the check passed (style, token, a lost
    // context); that must not take the page down, since the list does not need the map.
    let created: MapboxMap | null = null;
    try {
      created = webglSupported() ? createMap() : null;
    } catch {
      created = null;
    }
    if (!created) {
      setMapFailed(true);
      return listWithoutMap();
    }
    setMapFailed(false);
    const map = created;
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();
    appliedStyle.current = styleOf(layerRef.current, dark);
    // Bottom up: zoom, then the visitor's location (a dot that follows them
    // until they move the map), then the layer (owner's call, 2026-12-10).
    // The location stays in the browser, as for "around me".
    map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");
    map.addControl(
      new GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true,
        fitBoundsOptions: { maxZoom: 13 },
      }),
      "bottom-right",
    );
    const slot = new ControlSlot();
    map.addControl(slot, "bottom-right");
    setLayerSlot(slot.box);
    setCenter(view.current.center);

    const popup = new Popup({ offset: 20, maxWidth: "280px" });
    // The markers last loaded: a new layer is a new style, which starts without
    // the events' images, source and layers, so they are added again with these.
    let shown = toFeatures([]);
    async function decorate() {
      await addMarkerImages(map);
      showRelief(map, layerRef.current === "relief");
      if (!map.getSource(SOURCE)) {
        addEventLayers(map, dark);
      }
      (map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(shown);
    }
    map.on("style.load", () => void decorate());
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight: AbortController | undefined;

    /** {@code refresh}: a new filter, not a pan; the list dims until the answer is in. */
    async function load(refresh = false) {
      const bounds = map.getBounds();
      if (!bounds) {
        return;
      }
      inFlight?.abort();
      inFlight = new AbortController();
      if (refresh) {
        setRefreshing(true);
      }
      const params = new URLSearchParams(filterRef.current);
      params.set("locale", locale);
      params.set("south", bounds.getSouth().toFixed(4));
      params.set("west", bounds.getWest().toFixed(4));
      params.set("north", bounds.getNorth().toFixed(4));
      params.set("east", bounds.getEast().toFixed(4));
      try {
        const response = await fetch(`/api/points?${params}`, { signal: inFlight.signal });
        if (!response.ok) {
          setStatus("error");
          setRefreshing(false);
          return;
        }
        const page: PointsPage = await response.json();
        shown = toFeatures(page.items);
        (map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(shown);
        setPoints(page.items);
        setStatus(page.items.length === 0 ? "empty" : page.truncated ? "truncated" : "ready");
        setRefreshing(false);
      } catch (error) {
        // An aborted load was replaced by a newer one, which settles the state.
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setStatus("error");
          setRefreshing(false);
        }
      }
    }

    function schedule() {
      const center = map.getCenter();
      view.current = { center: [center.lng, center.lat], zoom: map.getZoom() };
      saveMapView(view.current);
      setCenter(view.current.center);
      setViewRadius(radiusOf(map));
      clearTimeout(timer);
      timer = setTimeout(load, DEBOUNCE_MS);
    }

    function open(at: LngLatLike, group: Point[]) {
      popup
        .setLngLat(at)
        .setDOMContent(popupContent([...group].sort(bySoonest), locale, hrefOf, t))
        .addTo(map);
    }

    function onPoint(event: { point: { x: number; y: number } }) {
      // Past the last cluster zoom, events sharing a start point lie on top of
      // each other; one click lists them all.
      const stacked = map.queryRenderedFeatures([event.point.x, event.point.y], { layers: ["points"] });
      const group = stacked.map((feature) => feature.properties as unknown as Point);
      const first = group[0];
      if (first) {
        open([first.longitude, first.latitude], group.filter((point) => samePlace(point, first)));
      }
    }

    function onCluster(event: { point: { x: number; y: number } }) {
      const cluster = map.queryRenderedFeatures([event.point.x, event.point.y], { layers: ["clusters"] })[0];
      const source = map.getSource(SOURCE) as GeoJSONSource | undefined;
      if (!cluster || !source || cluster.geometry.type !== "Point") {
        return;
      }
      const id = cluster.properties?.cluster_id as number;
      const at = cluster.geometry.coordinates as [number, number];
      source.getClusterLeaves(id, 50, 0, (error, found) => {
        const leaves = (found ?? []).map((leaf) => leaf.properties as unknown as Point);
        if (error || leaves.length === 0) {
          return;
        }
        // A cluster of events at one start point never comes apart by zooming.
        if (leaves.every((leaf) => samePlace(leaf, leaves[0]))) {
          open(at, leaves);
          return;
        }
        source.getClusterExpansionZoom(id, (zoomError, zoom) => {
          if (!zoomError && zoom != null) {
            map.easeTo({ center: at, zoom });
          }
        });
      });
    }

    const pointer = () => (map.getCanvas().style.cursor = "pointer");
    const arrow = () => (map.getCanvas().style.cursor = "");

    map.on("load", async () => {
      await decorate();
      map.on("click", "points", onPoint);
      map.on("click", "clusters", onCluster);
      for (const layer of ["points", "clusters"]) {
        map.on("mouseenter", layer, pointer);
        map.on("mouseleave", layer, arrow);
      }
      map.on("moveend", schedule);
      reloadRef.current = () => load(true);
      setViewRadius(radiusOf(map));
      setReady(true);
      load();
    });

    return () => {
      setReady(false);
      clearTimeout(timer);
      inFlight?.abort();
      reloadRef.current = null;
      mapRef.current = null;
      setLayerSlot(null);
      map.remove();
    };
    // hrefOf and t are rebuilt every render from the props listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, eventHref, accessToken, dark, t.openEvent]);

  // A new layer changes the style in place: the view and the markers stay.
  useEffect(() => {
    layerRef.current = layer;
    const map = mapRef.current;
    const style = styleOf(layer, dark);
    if (map && appliedStyle.current !== style) {
      appliedStyle.current = style;
      map.setStyle(style);
    } else if (map?.isStyleLoaded()) {
      // The map and the relief share their style: only the shading comes or goes.
      showRelief(map, layer === "relief");
    }
  }, [layer, dark]);

  // A new filter reloads the markers of the same view; the map itself stays.
  // Before the map has loaded there is nothing to reload: its first load reads the ref.
  useEffect(() => {
    if (filterRef.current === filterQuery) {
      return;
    }
    filterRef.current = filterQuery;
    reloadRef.current?.();
  }, [filterQuery]);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.getLayer("point-halo")) {
      map.setFilter("point-halo", ["==", ["get", "slug"], hovered ?? ""]);
    }
  }, [hovered]);

  /**
   * The map shows the circle of that radius around a place, and so its events.
   * No padding: the radius read back from the view is then the one set here.
   */
  function showCircle(lat: number, lon: number, radiusKm: number, duration: number) {
    const dLat = radiusKm / KM_PER_DEGREE;
    const dLon = radiusKm / (KM_PER_DEGREE * Math.cos((lat * Math.PI) / 180));
    mapRef.current?.fitBounds(
      [
        [lon - dLon, lat - dLat],
        [lon + dLon, lat + dLat],
      ],
      { padding: 0, duration },
    );
  }

  /** The wheel: the same centre, another radius; short, as it turns step by step. */
  function zoomToRadius(radiusKm: number) {
    const center = mapRef.current?.getCenter();
    if (center) {
      showCircle(center.lat, center.lng, radiusKm, 150);
    }
  }

  function showAround(lat: number, lon: number, radiusKm: number) {
    const map = mapRef.current;
    if (map) {
      const center = map.getCenter();
      before.current = { center: [center.lng, center.lat], zoom: map.getZoom() };
    }
    showCircle(lat, lon, radiusKm, 400);
    setAround(true);
  }

  // A list's radius moves the map behind it: the circle comes into view, and the view before it comes back when the filter goes.
  const focusLat = focus?.lat;
  const focusLon = focus?.lon;
  const focusRadius = focus?.radiusKm;
  const managed = focus !== undefined;
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) {
      return;
    }
    if (!managed) {
      // On the map page the view is the visitor's: nothing to go back to.
      beforeFocus.current = null;
      return;
    }
    if (focusLat !== undefined && focusLon !== undefined && focusRadius !== undefined) {
      if (!beforeFocus.current) {
        const center = map.getCenter();
        beforeFocus.current = { center: [center.lng, center.lat], zoom: map.getZoom() };
      }
      showCircle(focusLat, focusLon, focusRadius, 300);
    } else if (beforeFocus.current) {
      map.easeTo({ ...beforeFocus.current, duration: 400 });
      beforeFocus.current = null;
    }
  }, [ready, managed, focusLat, focusLon, focusRadius]);

  function goBack() {
    setAround(false);
    if (before.current) {
      mapRef.current?.easeTo({ ...before.current, duration: 400 });
      before.current = null;
    }
  }

  const notice = status === "empty" ? t.emptyView : status === "truncated" ? t.tooMany : null;
  // Narrows what the visible rectangle already holds, as the visitor types; no request.
  const needle = query.trim().toLocaleLowerCase(locale);
  // Soonest first, always (owner's call, 2026-12-10), each with its distance from the map's centre.
  const shown = (
    needle ? points.filter((point) => `${point.name} ${point.placeName}`.toLocaleLowerCase(locale).includes(needle)) : points
  )
    .toSorted(bySoonest)
    .map((point) => ({ point, km: kmBetween(center, point) }));
  const distance = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const count = t.inView.replace("{count}", String(shown.length));

  return (
    // Desktop: the map fills the page and the list floats over its left edge as an island.
    // Mobile: the map on top and the list below it, so neither hides the map's controls.
    <div className="map-fade-in absolute inset-0 flex flex-col md:block">
      <div className="relative min-h-0 flex-1 md:absolute md:inset-0">
        {/* The engine's stylesheet positions its container itself, so the size comes from a wrapper. */}
        <div className="absolute inset-0">
          <div ref={container} className="h-full w-full" />
        </div>
        {layerSlot && createPortal(<MapLayerSwitch layer={layer} dark={dark} onChange={setLayer} t={t.controls} />, layerSlot)}
        {mapFailed && (
          <div role="status" className="absolute inset-0 flex items-center justify-center bg-muted p-6 text-center md:pl-[26rem]">
            <p className="max-w-sm text-sm text-muted-foreground">
              {t.noWebgl}{" "}
              <Link href={feedHref} className="font-medium text-primary underline-offset-2 hover:underline">
                {t.noWebglLink}
              </Link>
            </p>
          </div>
        )}
      </div>

      {showList && (
        <>
      {/* Going to the events list, this island grows into it over the map (globals.css, list-grow). */}
      <ViewTransition name={LIST_TRANSITION} share="list-grow" default="none">
      <section
        aria-label={t.listLabel}
        className={cn(
          "z-10 flex flex-col overflow-hidden border-t bg-card",
          listOpen ? "max-h-[55%]" : "max-h-14",
          "md:absolute md:top-[4.5rem] md:bottom-14 md:left-3 md:max-h-none md:w-96 md:rounded-2xl md:border md:bg-card/95 md:shadow-xl md:backdrop-blur",
        )}
      >
        <button
          type="button"
          onClick={() => setListOpen((open) => !open)}
          aria-expanded={listOpen}
          {...tip("mapList")}
          className="flex shrink-0 items-center justify-between px-5 py-4 text-left md:pointer-events-none"
        >
          <span aria-live="polite" className="text-base font-semibold">
            {count}
          </span>
          <ChevronUp className={cn("h-5 w-5 text-muted-foreground transition-transform md:hidden", !listOpen && "rotate-180")} />
        </button>
        <div className={cn("min-h-0 flex-col overflow-y-auto", listOpen ? "flex" : "hidden", "md:flex")}>
          {/* Search and the filter button side by side; the open panel takes a row of its own and pushes the list down. */}
          <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t.search}</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.search}
                className="h-10 w-full rounded-full border bg-background pr-3 pl-9 text-sm focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              />
            </label>
            {filters}
          </div>
          {/* The radius is the map's own: the wheel shows and zooms the view; "around me" moves it. */}
          <QuickFilters
            filterQuery={filterQuery}
            radius={{ value: viewRadius, active: around, onRadius: zoomToRadius, onAround: showAround, onBack: goBack }}
            t={t.quick}
            className="px-3 pb-3"
          />
        <ul className={cn("flex flex-col gap-1 px-2 pb-2 transition-opacity duration-200", refreshing && "opacity-50")}>
          {shown.map(({ point, km }) => (
            <li key={point.slug}>
              <Link
                href={hrefOf(point.slug)}
                onMouseEnter={() => setHovered(point.slug)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(point.slug)}
                onBlur={() => setHovered(null)}
                className="flex gap-4 rounded-xl p-3 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <Thumbnail point={point} locale={locale} />
                <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                  <span className="flex items-center gap-2">
                    <span className="text-xs font-medium" style={{ color: ACTIVITY_COLOR[point.activityType] }}>
                      {t.activityLabels[point.activityType]}
                    </span>
                    <PriceBadge amount={point.priceAmount} currency={point.priceCurrency} locale={locale} labels={t.priceLabels} />
                  </span>
                  <span className="line-clamp-2 text-sm leading-snug font-semibold">{point.name}</span>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{formatTimeSpan(point.startsAt, point.endsAt, locale, t.until)}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{point.placeName}</span>
                    <span className="ml-auto shrink-0 pl-2 tabular-nums">
                      {distance.format(km < 10 ? Math.round(km * 10) / 10 : Math.round(km))} km
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
          {needle && shown.length === 0 && <li className="px-3 py-3 text-xs text-muted-foreground">{t.noMatch}</li>}
          {notice && <li className="px-3 py-3 text-xs text-muted-foreground">{notice}</li>}
        </ul>
        </div>
      </section>
      </ViewTransition>
        </>
      )}
    </div>
  );
}

/**
 * The event's own cover, else its activity's stand-in, else a tile in the
 * activity's colour, with the start day laid on it as a calendar leaf. Small
 * and lazy: the list can hold hundreds of rows.
 */
function Thumbnail({ point, locale }: { point: Point; locale: Locale }) {
  const standIn = defaultCover(point.activityType);
  const src = point.coverImageUrl ?? standIn?.small;
  const Icon = ACTIVITY_ICON[point.activityType];
  return (
    <span className="relative h-24 w-24 shrink-0">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          title={point.coverImageUrl ? (point.coverCredit ?? undefined) : undefined}
          loading="lazy"
          className="h-full w-full rounded-xl bg-muted object-cover"
        />
      ) : (
        <span
          className="flex h-full w-full items-end justify-end rounded-xl p-2 text-white"
          style={{ backgroundColor: ACTIVITY_COLOR[point.activityType] }}
        >
          <Icon className="h-6 w-6" />
        </span>
      )}
      <DateLeaf iso={point.startsAt} locale={locale} className="absolute top-1.5 left-1.5" />
    </span>
  );
}

/** Built with DOM calls, never an HTML string: event names come from outside. */
function popupContent(group: Point[], locale: Locale, hrefOf: (slug: string) => string, t: MapText): HTMLElement {
  const list = document.createElement("ul");
  list.className = "flex max-h-64 flex-col gap-3 overflow-y-auto pr-6 text-sm";

  for (const point of group) {
    const item = document.createElement("li");
    item.className = "flex flex-col gap-1";

    const kind = document.createElement("span");
    kind.className = "flex items-center gap-1.5 text-xs font-medium";
    kind.style.color = ACTIVITY_COLOR[point.activityType];
    const dot = document.createElement("span");
    dot.className = "h-2 w-2 rounded-full";
    dot.style.backgroundColor = ACTIVITY_COLOR[point.activityType];
    kind.append(dot, t.activityLabels[point.activityType]);

    const name = document.createElement("strong");
    name.textContent = point.name;

    const when = document.createElement("span");
    when.className = "text-xs text-muted-foreground";
    when.textContent = `${formatShortDate(point.startsAt, locale)} · ${formatTime(point.startsAt, locale)}`;

    const link = document.createElement("a");
    link.href = hrefOf(point.slug);
    link.textContent = t.openEvent;
    link.className = "font-medium text-primary underline-offset-2 hover:underline";

    item.append(kind, name, when, link);
    list.append(item);
  }
  return list;
}
