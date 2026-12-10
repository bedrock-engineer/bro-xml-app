import "maplibre-gl/dist/maplibre-gl.css";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { LoadedData } from "~/types/bro-data";
import type { BROLocationLayer } from "~/util/bro-id";
import {
  MapLayersPanel,
  MapLayersPopover,
  SearchBox,
} from "./map-controls.client";
import { useBasemap } from "./use-basemap";
import { useLayerVisibility } from "./use-layer-visibility";
import { useLoadedLocations } from "./use-loaded-locations";
import { useMapInit } from "./use-map-init";
import { useMapInteractions } from "./use-map-interaction-handlers";
import { useOverlays } from "./use-overlays";

interface MapProps {
  broData: Record<string, LoadedData>;
  selectedFileName: string | null;
  onMarkerClick: (filename: string) => void;
  onPickLocation: (broId: string, layer: BROLocationLayer) => void;
  onSearchBroId: (
    broId: string,
  ) => Promise<{ lat: number; lon: number } | null>;
}

/**
 * Thin composition of the map hooks: `useMapInit` owns the map instance
 * and the portal controls; the other hooks react to prop / UI-state
 * changes. The controls are React components rendered into the map's
 * control slots via `createPortal`.
 */
export function BROMap({
  broData,
  selectedFileName,
  onMarkerClick,
  onPickLocation,
  onSearchBroId,
}: MapProps) {
  if (typeof document === "undefined") {
    throw new TypeError("BROMap should only render on the client.");
  }

  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);

  const { mapRef, styleReady, portals } = useMapInit(containerRef);

  useMapInteractions(mapRef, { onMarkerClick, onPickLocation });

  const [basemap, setBasemap] = useBasemap(mapRef, styleReady);

  const { enabledOverlays, setOverlayEnabled } = useOverlays(
    mapRef,
    styleReady,
  );

  const { visibility, setLayerVisible } = useLayerVisibility(
    mapRef,
    styleReady,
  );

  useLoadedLocations(mapRef, styleReady, broData, selectedFileName);

  return (
    <>
      <div
        ref={containerRef}
        className="w-full h-[580px] rounded-sm border border-gray-6"
      />

      {portals &&
        createPortal(
          <SearchBox mapRef={mapRef} onSearchBroId={onSearchBroId} />,
          portals.search,
        )}

      {portals &&
        createPortal(
          <MapLayersPanel
            visibility={visibility}
            onVisibilityChange={setLayerVisible}
          />,
          portals.panel,
        )}

      {portals &&
        createPortal(
          <MapLayersPopover
            mapRef={mapRef}
            basemap={basemap}
            onBasemapChange={setBasemap}
            enabledOverlays={enabledOverlays}
            onOverlayChange={setOverlayEnabled}
          />,
          portals.layers,
        )}

      <p className="text-xs text-gray-11 mbs-1">{t("mapPickHint")}</p>
    </>
  );
}
