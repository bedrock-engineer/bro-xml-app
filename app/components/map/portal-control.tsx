import type { IControl } from "maplibre-gl";
import { swallowEvent } from "./map-controls.client";

/**
 * Generic MapLibre IControl that hands back a stable DOM element so a
 * React subtree can render into it via `createPortal`. All behaviour
 * lives in the React tree; this exists purely because MapLibre's
 * IControl contract demands an HTMLElement.
 *
 * MapLibre's pointer interactions (pan, zoom, double-click-to-zoom,
 * scroll-wheel) fire on the map canvas; stop-propagation listeners keep
 * gestures on the hosted widgets from leaking through to the map.
 */

export class PortalControl implements IControl {
  readonly element: HTMLDivElement;

  constructor(className = "maplibregl-ctrl") {
    const element = document.createElement("div");
    element.className = className;
    element.addEventListener("mousedown", swallowEvent);
    element.addEventListener("pointerdown", swallowEvent);
    element.addEventListener("dblclick", swallowEvent);
    // Passive: it only stops propagation, never preventDefault
    element.addEventListener("wheel", swallowEvent, { passive: true });
    this.element = element;
  }

  onAdd(): HTMLElement {
    return this.element;
  }

  onRemove(): void {
    this.element.remove();
  }
}
