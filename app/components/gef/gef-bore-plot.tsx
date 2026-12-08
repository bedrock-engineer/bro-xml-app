import type { BoreLayer, BoreSpecimen } from "@bedrock-engineer/gef-parser";
import {
  formatSpecimenCode,
  SPECIMEN_CODES,
} from "@bedrock-engineer/gef-parser/bore";
import { decodeBoreCode } from "@bedrock-engineer/gef-parser/bore-codes";
import * as Plot from "@observablehq/plot";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardTitle } from "~/components/card";
import { Legend, LegendItem } from "~/components/legend-item";
import { PlotDownloadButtons } from "~/components/plot-download-buttons";
import { PlotFigure } from "~/components/plot-figure";
import { SoilLegend } from "~/components/soil-legend";
import type { Locale } from "~/site/site-config";
import { useLocale } from "~/site/use-site";
import { injectHatchPatterns, type SoilBand } from "~/util/bro-lithology";
import { buildNenSoilBands, collectNenSoilLegend } from "~/util/nen-lithology";
import {
  createWatermarkMark,
  depthYAxis,
  hiddenXAxisConfig,
  MIN_LAYER_HEIGHT_PX,
  PLOT_MARGINS,
  type TranslateFunction,
} from "~/util/plot-config";

const SPECIMEN_COLOR = "#e11d48";
const GROUNDWATER_COLOR = "#2563eb";

const midDepth = (d: { depthTop: number; depthBottom: number }) =>
  d.depthTop + (d.depthBottom - d.depthTop) / 2;

interface GefBorePlotProps {
  layers: Array<BoreLayer>;
  specimens: Array<BoreSpecimen>;
  /** Groundwater depth during drilling, m below surface */
  groundwaterLevel: number | null;
  baseFilename: string;
  width?: number;
  height?: number;
}

/**
 * Bore log (boorstaat) of a GEF borehole: NEN 5104 soil composition bands,
 * the driller's remarks beside them, sample positions and the groundwater
 * level during drilling.
 */
export function GefBorePlot({
  layers,
  specimens,
  groundwaterLevel,
  baseFilename,
  width = 350,
  height = 800,
}: GefBorePlotProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);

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
        Plot.dot(specimens, {
          x: 1.1,
          y: midDepth,
          fill: SPECIMEN_COLOR,
          r: 4,
          symbol: "triangle",
          title: (specimen: BoreSpecimen) =>
            formatSpecimenTitle(specimen, locale, t as TranslateFunction),
          tip: true,
        }),
        ...(groundwaterLevel === null
          ? []
          : [
              Plot.ruleY([groundwaterLevel], {
                stroke: GROUNDWATER_COLOR,
                strokeWidth: 1.2,
                strokeDasharray: "4 3",
              }),
              Plot.text([groundwaterLevel], {
                x: 0,
                y: (depth: number) => depth,
                text: (depth: number) =>
                  `▽ ${t("waterLevel")} ${depth.toFixed(2)} m`,
                textAnchor: "start",
                dx: 3,
                dy: -3,
                fill: GROUNDWATER_COLOR,
                fontSize: 9,
                fontWeight: "bold",
                stroke: "white",
                strokeWidth: 2.5,
                paintOrder: "stroke",
              }),
            ]),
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
      <CardTitle>{t("boreLog")}</CardTitle>

      <PlotFigure
        render={render}
        deps={[layers, specimens, groundwaterLevel, width, height, locale, t]}
        containerRef={containerRef}
      />

      <SoilLegend
        soils={collectNenSoilLegend(layers)}
        idPrefix="gef-bore-legend"
      />

      {specimens.length > 0 && (
        <Legend className="mbs-2">
          <LegendItem
            label={t("specimen")}
            swatch={
              <svg aria-hidden="true" viewBox="0 0 10 8" className="w-2.5 h-2">
                <path d="M5 0 10 8H0Z" fill={SPECIMEN_COLOR} />
              </svg>
            }
          />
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
