import {
  Map as MaplibreMap,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type LngLatBoundsLike,
} from "maplibre-gl";
// MapLibre v6 resolves its worker via `new URL(..., import.meta.url)`,
// which Vite cannot rewrite (404 from .vite/deps in dev, missing asset
// in the build), so point it at a Vite-bundled worker explicitly. Use
// `?worker&url` rather than plain `?url`: the dist worker imports its
// sibling maplibre-gl-shared.mjs, which only `?worker` bundles in.
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { type RefObject, useEffect, useRef, useState } from "react";
import { createMapStyle, registerCptIcons } from "./map-style.client";
import { PortalControl } from "./portal-control";

setWorkerUrl(maplibreWorkerUrl);

/**
 * Production tiles live on R2 (the bucket's CORS allows only the app
 * origin); dev uses a gitignored local copy in public/ so the map also
 * works offline. Resolved lazily — `location` only exists client-side.
 */
function pmtilesUrl(): string {
  return import.meta.env.DEV
    ? `${globalThis.location.origin}/bro_locations.pmtiles`
    : "https://r2.eu.bedrock.engineer/bro_locations.pmtiles";
}

const netherlandsBounds: LngLatBoundsLike = [
  [3, 50.5],
  [7.5, 53.8],
];

const maxBounds: LngLatBoundsLike = [
  [2, 50],
  [8.5, 54.3],
];

interface MapPortals {
  search: HTMLDivElement;
  panel: HTMLDivElement;
  layers: HTMLDivElement;
}

interface MapInitResult {
  mapRef: RefObject<MaplibreMap | null>;
  /**
   * True once the style's initial `load` event has fired. The style is
   * never replaced (basemap switching only toggles layer visibility),
   * so this flips exactly once; effects that mutate the style gate on
   * it instead of `map.isStyleLoaded()`, which is false any time the
   * map is busy (tiles in flight, pending mutations).
   */
  styleReady: boolean;
  /**
   * Null until the map has mounted. Once set, each field is a stable
   * DOM node the caller renders into via `createPortal`. Cleared on
   * unmount so the portals leave the React tree before the nodes are
   * removed.
   */
  portals: MapPortals | null;
}

export function useMapInit(
  containerRef: RefObject<HTMLDivElement | null>,
): MapInitResult {
  const mapRef = useRef<MaplibreMap | null>(null);
  const [portals, setPortals] = useState<MapPortals | null>(null);
  const [styleReady, setStyleReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const map = new MaplibreMap({
      container,
      style: createMapStyle(pmtilesUrl()),
      bounds: netherlandsBounds,
      maxBounds,
      minZoom: 5,
      maxZoom: 18,
    });

    registerCptIcons(map);

    void map.once("load", () => {
      setStyleReady(true);
    });

    map.addControl(new NavigationControl({ showCompass: false }), "top-right");

    // Styled as a MapLibre button group so it matches the zoom buttons
    const layersControl = new PortalControl(
      "maplibregl-ctrl maplibregl-ctrl-group",
    );
    map.addControl(layersControl, "top-right");
    map.addControl(new ScaleControl({ unit: "metric" }), "bottom-left");

    const searchControl = new PortalControl();
    map.addControl(searchControl, "top-left");

    const panelControl = new PortalControl();
    map.addControl(panelControl, "top-left");

    mapRef.current = map;
    setPortals({
      search: searchControl.element,
      panel: panelControl.element,
      layers: layersControl.element,
    });

    return () => {
      setPortals(null);
      setStyleReady(false);
      map.remove();
      mapRef.current = null;
    };
  }, [containerRef]);

  return { mapRef, styleReady, portals };
}
