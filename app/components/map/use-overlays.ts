import type { Map as MaplibreMap } from "maplibre-gl";
import { type RefObject, useEffect, useState } from "react";
import { type OverlayId, overlayLayerId, overlays } from "./map-layers";

interface OverlaysResult {
  enabledOverlays: ReadonlySet<OverlayId>;
  setOverlayEnabled: (id: OverlayId, enabled: boolean) => void;
}

/**
 * Overlay toggles. Like the basemap, every overlay is in the style from
 * startup (hidden), so toggling only flips layer visibility.
 */
export function useOverlays(
  mapRef: RefObject<MaplibreMap | null>,
  styleReady: boolean,
): OverlaysResult {
  const [enabledOverlays, setEnabledOverlays] = useState<
    ReadonlySet<OverlayId>
  >(() => new Set());

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady) {
      return;
    }
    for (const definition of overlays) {
      map.setLayoutProperty(
        overlayLayerId(definition.id),
        "visibility",
        enabledOverlays.has(definition.id) ? "visible" : "none",
      );
    }
  }, [mapRef, styleReady, enabledOverlays]);

  const setOverlayEnabled = (id: OverlayId, enabled: boolean) => {
    setEnabledOverlays((previous) => {
      const next = new Set(previous);
      if (enabled) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  return { enabledOverlays, setOverlayEnabled };
}
