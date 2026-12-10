import type { BoreLayer, BoreSpecimen } from "@bedrock-engineer/gef-parser";
import {
  formatSpecimenCode,
  SPECIMEN_CODES,
} from "@bedrock-engineer/gef-parser/bore";
import { decodeBoreCode } from "@bedrock-engineer/gef-parser/bore-codes";
import * as Plot from "@observablehq/plot";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardTitle } from "~/components/card";
import { Legend, LegendItem } from "~/components/legend-item";
import { PlotDownloadButtons } from "~/components/plot-download-buttons";
import { PlotFigure } from "~/components/plot-figure";
import { SegmentedControl } from "~/components/segmented-control";
import { SoilLegend } from "~/components/soil-legend";
import type { Locale } from "~/site/site-config";
import { useLocale } from "~/site/use-site";
import { analytics } from "~/util/analytics";
import { injectHatchPatterns, type SoilBand } from "~/util/bro-lithology";
import { buildNenSoilBands, collectNenSoilLegend } from "~/util/nen-lithology";
import {
  createWatermarkMark,
  depthYAxis,
  groundwaterMarks,
  hiddenXAxisConfig,
  MIN_LAYER_HEIGHT_PX,
  PLOT_MARGINS,
  type TranslateFunction,
} from "~/util/plot-config";

const SPECIMEN_COLOR = "#e11d48";
/** Sample intervals sit in a narrow column right of the soil bands, as the
 *  lab-sample columns do in the BHR-GT bore log */
const SPECIMEN_X1 = 1.01;
const SPECIMEN_X2 = 1.06;

const midDepth = (d: { depthTop: number; depthBottom: number }) =>
  d.depthTop + (d.depthBottom - d.depthTop) / 2;

interface GefBorePlotProps {
  layers: Array<BoreLayer>;
  specimens: Array<BoreSpecimen>;
  /** Groundwater depth during drilling, m below surface */
  groundwaterLevel: number | null;
  /** Surface elevation (m NAP), enables the m-NAP depth-axis toggle */
  surfaceNap: number | null;
  baseFilename: string;
  width?: number;
  height?: number;
}

/**
 * Bore log (boorstaat) of a GEF borehole: NEN 5104 soil composition bands,
 * the driller's remarks beside them, sample intervals and the groundwater
 * level during drilling. Laid out like the BHR-GT bore log.
 */
export function GefBorePlot({
  layers,
  specimens,
  groundwaterLevel,
  surfaceNap,
  baseFilename,
  // The soil column is as wide as the BHR-GT bore log's (150 px); the wide
  // right margin holds the driller's remarks
  width = PLOT_MARGINS.left + 150 + PLOT_MARGINS.right,
  height = 800,
}: GefBorePlotProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const [napMode, setNapMode] = useState(false);
  // In NAP mode the y axis still positions by depth, but tick labels show the
  // NAP elevation (surface − depth) instead of depth below surface.
  const useNap = napMode && surfaceNap !== null;

  function render() {
    if (layers.length === 0) {
      return null;
    }

    const minDepth = Math.min(...layers.map((layer) => layer.depthTop));
    const maxDepth = Math.max(...layers.map((layer) => layer.depthBottom));
    const plotHeight = height - PLOT_MARGINS.top - PLOT_MARGINS.bottom;
    const pixelsPerMeter = plotHeight / (maxDepth - minDepth);
    const labelledLayers = layers.filter(
      (layer) =>
        (layer.depthBottom - layer.depthTop) * pixelsPerMeter >=
        MIN_LAYER_HEIGHT_PX,
    );

    const bands = buildNenSoilBands(layers);
    const hatchedBands = bands.filter((band) => band.hatchId);

    const plot = Plot.plot({
      style: { overflow: "visible", backgroundColor: "white" },
      width,
      height,
      marginLeft: PLOT_MARGINS.left,
      marginRight: PLOT_MARGINS.right,
      marginBottom: PLOT_MARGINS.bottom,
      // Pass fill values verbatim (hex colours and url(#pattern) refs)
      color: { type: "identity" },
      x: hiddenXAxisConfig,
      y: {
        ...depthYAxis(t as TranslateFunction),
        domain: [minDepth, maxDepth],
        ...(useNap && {
          label: "m NAP",
          tickFormat: (depth: number) => (surfaceNap - depth).toFixed(1),
        }),
      },
      marks: [
        Plot.rect(bands, {
          x1: "x1",
          x2: "x2",
          y1: "y1",
          y2: "y2",
          fill: "color",
          stroke: "white",
          strokeWidth: 0.5,
        }),
        Plot.rect(hatchedBands, {
          x1: "x1",
          x2: "x2",
          y1: "y1",
          y2: "y2",
          fill: (band: SoilBand) => `url(#${band.hatchId})`,
          stroke: null,
        }),
        // Transparent full-width overlay carrying the per-layer tooltip
        Plot.rect(layers, {
          x1: 0,
          x2: 1,
          y1: "depthTop",
          y2: "depthBottom",
          fill: "transparent",
          title: formatLayerTitle,
          tip: true,
        }),
        // Soil description inside layers tall enough to hold it
        Plot.text(labelledLayers, {
          x: 0.5,
          y: midDepth,
          text: (layer: BoreLayer) => decodeBoreCode(layer.soilCode),
          fill: "black",
          stroke: "white",
          strokeWidth: 2,
          paintOrder: "stroke",
          fontSize: 9,
          textAnchor: "middle",
          lineWidth: 8,
          lineHeight: 1,
        }),
        // The driller's remarks in the right margin
        Plot.text(labelledLayers, {
          x: 1,
          y: midDepth,
          text: (layer: BoreLayer) => layer.description ?? "",
          fontSize: 9,
          textAnchor: "start",
          dx: 22,
          lineWidth: 16,
          lineHeight: 1,
        }),
        Plot.rect(specimens, {
          x1: SPECIMEN_X1,
          x2: SPECIMEN_X2,
          y1: "depthTop",
          y2: "depthBottom",
          fill: SPECIMEN_COLOR,
          stroke: "white",
          strokeWidth: 0.5,
          title: (specimen: BoreSpecimen) =>
            formatSpecimenTitle(specimen, locale, t as TranslateFunction),
          tip: true,
        }),
        // Groundwater level during drilling
        ...groundwaterMarks(
          groundwaterLevel,
          t as TranslateFunction,
          useNap ? surfaceNap : null,
        ),
        Plot.frame(),
        createWatermarkMark(t("chartWatermark")),
      ],
    });

    // Inject the hatch <pattern> defs the bands reference via url(#…).
    const svg = (
      plot.tagName.toLowerCase() === "svg" ? plot : plot.querySelector("svg")
    ) as SVGElement | null;
    if (svg) {
      injectHatchPatterns(svg);
    }

    return plot;
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>{t("boreLog")}</CardTitle>
        {surfaceNap !== null && (
          <SegmentedControl
            aria-label={t("verticalReference")}
            value={napMode ? "nap" : "mv"}
            onChange={(reference) => {
              analytics.capture("chart_option_changed", {
                chart: "gef_bore",
                option: "vertical_reference",
                value: reference,
              });
              setNapMode(reference === "nap");
            }}
            options={[
              { value: "mv", label: "m -mv" },
              { value: "nap", label: "m NAP" },
            ]}
          />
        )}
      </div>

      <PlotFigure
        render={render}
        deps={[
          layers,
          specimens,
          groundwaterLevel,
          surfaceNap,
          useNap,
          width,
          height,
          locale,
          t,
        ]}
        containerRef={containerRef}
      />

      <SoilLegend
        soils={collectNenSoilLegend(layers)}
        idPrefix="gef-bore-legend"
      />

      {specimens.length > 0 && (
        <Legend className="mbs-2">
          <LegendItem color={SPECIMEN_COLOR} label={t("specimen")} />
        </Legend>
      )}

      <PlotDownloadButtons
        containerRef={containerRef}
        filename={`${baseFilename}-boorstaat`}
      />
    </Card>
  );
}

function formatLayerTitle(layer: BoreLayer): string {
  const lines = [
    `${layer.depthTop.toFixed(2)} – ${layer.depthBottom.toFixed(2)} m`,
    [layer.soilCode, ...layer.additionalCodes].join(" "),
  ];
  if (layer.soilText && layer.soilText !== layer.soilCode) {
    lines.push(layer.soilText);
  }
  if (layer.description) {
    lines.push(layer.description);
  }
  return lines.join("\n");
}

function formatSpecimenTitle(
  specimen: BoreSpecimen,
  locale: Locale,
  t: TranslateFunction,
): string {
  const code = specimen.monstercode ? ` (${specimen.monstercode})` : "";
  const details = [
    formatSpecimenCode(
      specimen.geroerdOngeroerd,
      SPECIMEN_CODES.geroerd,
      locale,
    ),
    formatSpecimenCode(
      specimen.monstersteekapparaat,
      SPECIMEN_CODES.monstersteekapparaat,
      locale,
    ),
    formatSpecimenCode(
      specimen.monstermethode,
      SPECIMEN_CODES.monstermethode,
      locale,
    ),
  ].filter(Boolean);

  return [
    `${t("specimen")} ${specimen.specimenNumber}${code}`,
    `${specimen.depthTop.toFixed(2)} – ${specimen.depthBottom.toFixed(2)} m`,
    ...(details.length > 0 ? [details.join(", ")] : []),
  ].join("\n");
}
