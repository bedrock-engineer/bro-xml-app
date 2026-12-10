import type { InvestigatedInterval } from "@bedrock-engineer/bro-xml-parser";
import * as Plot from "@observablehq/plot";
import {
  createWatermarkMark,
  depthYAxis,
  type TranslateFunction,
} from "~/util/plot-config";
import { nestPlots, type NestedPlotPanel } from "~/util/nest-plots";

export interface DeterminationConfig {
  key: string;
  getValue: (d: InvestigatedInterval) => number | null | undefined;
  domain: [number, number];
  label: string;
  unit: string;
  ticks: number;
}

/** A determination value placed on the depth axis: both depths present. */
interface PlottablePoint {
  value: number;
  beginDepth: number;
  endDepth: number;
}

const FIRST_COL_WIDTH = 200;
const OTHER_COL_WIDTH = 160;
const FIRST_MARGIN_LEFT = 50;
const OTHER_MARGIN_LEFT = 10;
const MARGIN_RIGHT = 5;
const PLOT_HEIGHT = 400;

interface BuildDepthProfilesOptions {
  intervals: Array<InvestigatedInterval>;
  determinations: Array<DeterminationConfig>;
  maxDepth: number;
  t: TranslateFunction;
}

/**
 * Build a combined depth-profile figure: one narrow Plot column per available
 * determination, sharing a single depth axis, nested into one parent SVG.
 * Returns null when there are no determinations to plot.
 */
export function buildDepthProfilesPlot({
  intervals,
  determinations,
  maxDepth,
  t,
}: BuildDepthProfilesOptions): (SVGSVGElement | HTMLElement) | null {
  if (determinations.length === 0) {
    return null;
  }

  const panels = determinations.map((det, index): NestedPlotPanel => {
    const isFirst = index === 0;
    const colWidth = isFirst ? FIRST_COL_WIDTH : OTHER_COL_WIDTH;

    const dataPoints = intervals.flatMap((interval): Array<PlottablePoint> => {
      const value = det.getValue(interval);
      return value != null &&
        interval.beginDepth != null &&
        interval.endDepth != null
        ? [
            {
              value,
              beginDepth: interval.beginDepth.value,
              endDepth: interval.endDepth.value,
            },
          ]
        : [];
    });

    if (dataPoints.length === 0) {
      return { plot: null, width: colWidth };
    }

    // Auto-extend the domain when data falls outside the configured range in
    // either direction (e.g. peat with bulk density < 1 g/cm³, or water
    // content > 100%), so no point is clipped away.
    const values = dataPoints.map((d) => d.value);
    const maxValue = Math.max(...values);
    const minValue = Math.min(...values);
    const xDomain: [number, number] = [
      minValue < det.domain[0] ? minValue * 0.9 : det.domain[0],
      maxValue > det.domain[1] ? maxValue * 1.1 : det.domain[1],
    ];

    const childPlot = Plot.plot({
      width: colWidth,
      height: PLOT_HEIGHT,
      style: { backgroundColor: "transparent" },
      marginLeft: isFirst ? FIRST_MARGIN_LEFT : OTHER_MARGIN_LEFT,
      marginRight: MARGIN_RIGHT,
      marginTop: 30,
      marginBottom: 50,
      x: {
        domain: xDomain,
        label: `${det.label} (${det.unit})`,
        grid: true,
        ticks: det.ticks,
      },
      y: {
        ...depthYAxis(t),
        domain: [0, maxDepth],
        ...(isFirst ? {} : { axis: null }),
      },
      marks: [
        Plot.frame(),
        Plot.dot(dataPoints, {
          x: "value",
          y: (d: PlottablePoint) => (d.endDepth + d.beginDepth) / 2,
          symbol: "times",
          stroke: "#2563eb",
          strokeWidth: 2,
          title: (d: PlottablePoint) =>
            `${d.beginDepth.toFixed(2)} – ${d.endDepth.toFixed(2)} m\n${det.label}: ${d.value.toFixed(2)} ${det.unit}`,
          tip: true,
        }),
        createWatermarkMark(t("chartWatermark"), { dy: 30 }),
      ],
    });

    return { plot: childPlot, width: colWidth };
  });

  return nestPlots(panels, PLOT_HEIGHT);
}
