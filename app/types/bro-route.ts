import type { BROFetchErrorKind } from "~/util/bro-api.server";
import { analytics } from "~/util/analytics";
import {
  type BROData,
  getFileType,
  getLocation,
  type LoadedData,
} from "./bro-data";

/**
 * What the /:broId route hands the App: the parsed object, or — on a client
 * navigation that failed — the classified error, so the App stays mounted
 * and can report it inline (document requests throw instead and render the
 * route's ErrorBoundary).
 */
export type RouteObjectResult =
  { broId: string; data: BROData } | { broId: string; error: RouteObjectError };

interface RouteObjectError {
  kind: BROFetchErrorKind | "invalid" | "error";
  /** The BRO's own rejection reason (Dutch prose), when it gave one. */
  reason?: string;
}

/** The shape the /:broId loader throws for the route ErrorBoundary. */
export type BroRouteErrorData = RouteObjectError & { broId: string };

/**
 * Camera flights: the map's search box needs the searched object's WGS84
 * coordinates once its loader data arrives. The clientLoader resolves these,
 * so resolution happens exactly once per load (no render-effect involved).
 */
const pendingFlights = new Map<
  string,
  (coords: { lat: number; lon: number } | null) => void
>();

export function registerFlight(
  broId: string,
): Promise<{ lat: number; lon: number } | null> {
  return new Promise((resolve) => {
    pendingFlights.set(broId, resolve);
  });
}

export function resolveFlight(broId: string, data: LoadedData | null): void {
  const resolve = pendingFlights.get(broId);
  if (!resolve) {
    return;
  }
  pendingFlights.delete(broId);
  if (!data) {
    resolve(null);
    return;
  }
  flightCoords(data).then(resolve, () => {
    resolve(null);
  });
}

async function flightCoords(
  data: LoadedData,
): Promise<{ lat: number; lon: number } | null> {
  const location = getLocation(data);
  if (!location) {
    return null;
  }
  // proj4 loads on demand; flights only happen once the map is in use
  const { toWgs84 } = await import("~/util/coordinates");
  return toWgs84(location);
}

/**
 * How a pending route load was initiated, for analytics. Absent means the
 * user arrived via a direct link ("route").
 */
const loadSources = new Map<string, "map" | "search">();

export function rememberLoadSource(
  broId: string,
  source: "map" | "search",
): void {
  loadSources.set(broId, source);
}

function takeLoadSource(broId: string): "map" | "route" | "search" {
  const source = loadSources.get(broId) ?? "route";
  loadSources.delete(broId);
  return source;
}

/** Capture a completed load. Called from the clientLoader: once per load. */
export function captureObjectLoaded(data: BROData, broId: string): void {
  const source = takeLoadSource(broId);
  analytics.capture("bro_location_loaded", {
    file_type: getFileType(data),
    source,
  });
}

/**
 * Capture a failed load (the registry-side twin of file_upload_failed).
 * Called from the clientLoader's catch, once per failed load.
 */
export function captureObjectLoadFailed(
  broId: string,
  kind: RouteObjectError["kind"],
): void {
  const source = takeLoadSource(broId);
  analytics.capture("bro_location_load_failed", {
    kind,
    source,
    // The domain prefix only (CPT, BHR, GMW, GLD): low cardinality, and
    // enough to see which object types fail.
    object_type: broId.replace(/\d+$/, ""),
  });
}
