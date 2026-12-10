import * as Plot from "@observablehq/plot";
import { scaleLinear, type ScaleLinear } from "d3-scale";

/** Minimal shape of i18next's t() used by plot builders (dynamic keys → string). */
export type TranslateFunction = (key: string) => string;

/** Categorical palette for distinguishing multiple series/tests within a plot. */
export const CHART_COLORS: Array<string> = [
  "#2563eb", // blue
  "#dc2626", // red
  "#16a34a", // green
  "#9333ea", // purple
  "#ea580c", // orange
  "#0891b2", // cyan
];

export const PLOT_MARGINS = {
  left: 50,
  right: 220,
  bottom: 20,
  top: 30,
} as const;

export const MIN_LAYER_HEIGHT_PX = 15;

/** y-scale options for a depth axis, depth increasing downward */
export function depthYAxis(t: TranslateFunction) {
  return {
    reverse: true,
    label: `${t("depth")} (m)`,
    grid: true,
  };
}

export const hiddenXAxisConfig = {
  axis: null,
  domain: [0, 1] as [number, number],
};

const GROUNDWATER_COLOR = "#2563eb";

/**
 * Groundwater level in a bore log: a dashed line with a ▽ label, in depth
 * below surface. With a NAP surface level the label shows the NAP elevation.
 */
export function groundwaterMarks(
  depth: number | null | undefined,
  t: TranslateFunction,
  surfaceNap?: number | null,
) {
  if (depth == null) {
    return [];
  }
  const label =
    surfaceNap == null
      ? `▽ ${t("waterLevel")} ${depth.toFixed(2)} m`
      : `▽ ${t("waterLevel")} ${(surfaceNap - depth).toFixed(2)} m NAP`;
  return [
    Plot.ruleY([depth], {
      stroke: GROUNDWATER_COLOR,
      strokeWidth: 1.2,
      strokeDasharray: "4 3",
    }),
    Plot.text([label], {
      x: 0,
      y: depth,
      text: (d: string) => d,
      textAnchor: "start",
      dx: 3,
      dy: -3,
      fill: GROUNDWATER_COLOR,
      fontSize: 9,
      fontWeight: "bold",
      // White halo keeps the label legible over the soil bands.
      stroke: "white",
      strokeWidth: 2.5,
      paintOrder: "stroke",
    }),
  ];
}

interface WatermarkOptions {
  frameAnchor?: "bottom-right" | "top-right";
  dx?: number;
  dy?: number;
}

export function createWatermarkMark(text: string, options?: WatermarkOptions) {
  return Plot.text([text], {
    frameAnchor: options?.frameAnchor ?? "bottom-right",
    dx: options?.dx ?? 0,
    dy: options?.dy ?? 15,
    fill: "gray",
    fontSize: 8,
  });
}

interface LayerWithBoundaries {
  upperBoundary: number;
  lowerBoundary: number;
}

/**
 * Filter layers to only include those tall enough in pixels to display labels
 */
export function filterLayersByPixelHeight<T extends LayerWithBoundaries>(
  layers: Array<T>,
  plotHeight: number,
  minDepth: number,
  maxDepth: number,
  minHeightPx = MIN_LAYER_HEIGHT_PX,
): Array<T> {
  const depthRange = maxDepth - minDepth;
  const pixelsPerMeter = plotHeight / depthRange;

  return layers.filter((layer) => {
    const layerThickness = layer.lowerBoundary - layer.upperBoundary;
    const layerHeightPx = layerThickness * pixelsPerMeter;
    return layerHeightPx >= minHeightPx;
  });
}

/** Domain + pixel range of a bore plot's depth axis — the single source of
 *  truth shared by Observable Plot's y scale and the HTML details table's d3
 *  scale, so the two can never drift. Range maps `minDepth`→top, `maxDepth`→
 *  bottom (depth increasing downward). */
interface DepthScaleSpec {
  domain: [number, number];
  range: [number, number];
}

function depthScaleSpec(
  height: number,
  minDepth: number,
  maxDepth: number,
  marginTop: number = PLOT_MARGINS.top,
): DepthScaleSpec {
  return {
    domain: [minDepth, maxDepth],
    range: [marginTop, height - PLOT_MARGINS.bottom],
  };
}

/**
 * d3 depth→pixel scale for the HTML overlay, built from the shared
 * {@link depthScaleSpec} so its rows align with the SVG chart's layers.
 */
export function makeDepthToPixel(
  height: number,
  minDepth: number,
  maxDepth: number,
  marginTop: number = PLOT_MARGINS.top,
): ScaleLinear<number, number> {
  const { domain, range } = depthScaleSpec(
    height,
    minDepth,
    maxDepth,
    marginTop,
  );
  return scaleLinear().domain(domain).range(range);
}

/**
 * Observable Plot y-scale options for a bore plot, sharing domain + range with
 * {@link makeDepthToPixel} via {@link depthScaleSpec}. The explicit range
 * already orients depth downward, so (unlike {@link depthYAxis}, which
 * lets Plot infer its range) no `reverse` is needed.
 */
export function depthYScaleOptions(
  height: number,
  minDepth: number,
  maxDepth: number,
  marginTop: number = PLOT_MARGINS.top,
) {
  const { domain, range } = depthScaleSpec(
    height,
    minDepth,
    maxDepth,
    marginTop,
  );
  return {
    grid: true,
    domain,
    range,
  };
}

/**
 * Group a flat list of per-test points by test index, dropping empty groups.
 * Shared by the lab plots that draw one line per test.
 */
export function groupByTest<T extends { testIndex: number }>(
  tests: Array<unknown>,
  points: Array<T>,
): Array<Array<T>> {
  return tests
    .map((_, index) => points.filter((d) => d.testIndex === index))
    .filter((group) => group.length > 0);
}
