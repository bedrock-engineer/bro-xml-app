import * as Plot from "@observablehq/plot";
import { usePostHog } from "@posthog/react";
import { useState } from "react";
import {
  Button,
  CheckboxButton,
  CheckboxField,
  CheckboxGroup,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
} from "react-aria-components";
import { useTranslation } from "react-i18next";
import type { ChartColumn, CPTChartRow } from "~/util/chart-axes";
import { createWatermarkMark } from "~/util/plot-config";
import { useStickyState } from "~/util/use-sticky-state";
import { Card, CardTitle } from "~/components/card";
import { PlotFigure } from "~/components/plot-figure";
import { RadioButtonGroup } from "~/components/radio-button-group";
import { ClassicCptPlot } from "./classic-cpt-plot";

const Y_AXIS_STORAGE_KEY = "cpt_y_axis";

function isDepthChartColumn(col: ChartColumn): boolean {
  return (
    col.key === "penetrationLength" ||
    col.key === "depth" ||
    col.key === "elevationNAP"
  );
}

interface CptPlotsProps {
  data: Array<CPTChartRow>;
  xAxis: ChartColumn;
  yAxis: ChartColumn;
  availableChartColumns: Array<ChartColumn>;
  yAxisOptions?: Array<ChartColumn>;
  width?: number;
  height?: number;
  baseFilename: string;
}

export function CptPlots({
  data,
  xAxis: initialXAxis,
  yAxis: initialYAxis,
  availableChartColumns,
  yAxisOptions = [],
  width = 300,
  height = 800,
  baseFilename,
}: CptPlotsProps) {
  const { t } = useTranslation();
  const posthog = usePostHog();
  const [selectedAxes, setSelectedAxes] = useState([initialXAxis.key]);
  // Sticky so the preference (e.g. plotting against NAP elevation) carries
  // over to the next CPT, also after clearing files or reloading the page.
  // A stored key the current file doesn't offer falls back to the detected
  // default via `currentYAxis` below, without overwriting the preference.
  const [selectedYAxis, setSelectedYAxis] = useStickyState<keyof CPTChartRow>(
    Y_AXIS_STORAGE_KEY,
    initialYAxis.key,
  );
  const [showClassic, setShowClassic] = useState(false);
  const [fixedDomains, setFixedDomains] = useState(false);

  const xAxisOptions = availableChartColumns.filter(
    (col) => !isDepthChartColumn(col),
  );

  const currentYAxis =
    yAxisOptions.find((opt) => opt.key === selectedYAxis) ?? initialYAxis;

  return (
    <Card>
      <CardTitle>{t("graphs")}</CardTitle>

      <div className="mbe-4 grid gap-2">
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <RadioButtonGroup
            value={showClassic ? "classic" : "columns"}
            onChange={(v) => {
              posthog.capture("chart_option_changed", {
                chart: "cpt",
                option: "chart_type",
                value: v,
              });
              setShowClassic(v === "classic");
            }}
            label={t("chartType")}
            options={[
              { value: "columns", label: t("columnCharts") },
              { value: "classic", label: t("classicCptChart") },
            ]}
            className="text-sm text-gray-12"
          />

          <RadioButtonGroup
            value={fixedDomains ? "fixed" : "auto"}
            onChange={(v) => {
              posthog.capture("chart_option_changed", {
                chart: "cpt",
                option: "axis_ranges",
                value: v,
              });
              setFixedDomains(v === "fixed");
            }}
            label={t("axisRanges")}
            options={[
              { value: "auto", label: t("autoDomains") },
              { value: "fixed", label: t("fixedDomains") },
            ]}
            className="text-sm text-gray-12"
          />
        </div>

        <CheckboxGroup
          value={selectedAxes}
          onChange={(v) => {
            posthog.capture("chart_option_changed", {
              chart: "cpt",
              option: "columns",
              value: v,
            });
            setSelectedAxes(v as Array<keyof CPTChartRow>);
          }}
          isDisabled={showClassic}
          className="data-disabled:opacity-50"
        >
          <Label className="block text-sm font-medium text-gray-12 mbe-2">
            {t("columns")}
          </Label>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {xAxisOptions.map((x) => (
              <CheckboxField key={x.key} value={x.key}>
                <CheckboxButton className="flex items-center gap-2 group data-disabled:cursor-not-allowed">
                  <div className="size-4 border-2 border-gray-6 rounded-sm flex items-center justify-center group-data-selected:bg-green-9 group-data-selected:border-green-9 group-data-hovered:border-gray-8 group-data-selected:group-data-hovered:bg-green-10 group-data-pressed:scale-95 transition-colors motion-safe:transition-[color,background-color,border-color,scale]">
                    <svg
                      viewBox="0 0 18 18"
                      className="size-3 fill-none stroke-white stroke-2 opacity-0 group-data-selected:opacity-100"
                    >
                      <polyline points="1 9 7 14 15 4" />
                    </svg>
                  </div>

                  <span className="text-sm text-gray-12">
                    {x.name} ({x.unit})
                  </span>
                </CheckboxButton>
              </CheckboxField>
            ))}
          </div>
        </CheckboxGroup>

        <div className="flex-1">
          {yAxisOptions.length > 1 ? (
            <Select
              value={currentYAxis.key}
              onChange={(key) => {
                posthog.capture("chart_option_changed", {
                  chart: "cpt",
                  option: "y_axis",
                  value: key,
                });
                setSelectedYAxis(key as keyof CPTChartRow);
              }}
              className="w-full max-w-2xs"
            >
              <Label className="block text-sm font-medium text-gray-12 mbe-1">
                {t("yAxisVertical")}
              </Label>

              <Button className="w-full px-3 py-2 bg-gray-1 border border-gray-6 rounded-sm text-sm text-gray-12 text-start flex justify-between items-center hover:bg-gray-2">
                <SelectValue />
                <span aria-hidden="true">▼</span>
              </Button>

              <Popover className="w-(--trigger-width) bg-gray-1 border border-gray-6 rounded-sm shadow-lg">
                <ListBox className="max-h-60 overflow-auto p-1">
                  {yAxisOptions.map((opt) => (
                    <ListBoxItem
                      key={opt.key}
                      id={opt.key}
                      className="px-3 py-2 text-sm text-gray-12 cursor-pointer hover:bg-green-2 rounded-sm data-selected:bg-green-3"
                    >
                      {opt.name} ({opt.unit})
                    </ListBoxItem>
                  ))}
                </ListBox>
              </Popover>
            </Select>
          ) : (
            <div>
              <span className="block text-sm font-medium text-gray-12 mbe-1">
                {t("yAxisVertical")}
              </span>

              <div className="px-3 py-2 bg-gray-2 border border-gray-6 rounded-sm text-sm text-gray-12">
                {currentYAxis.name} ({currentYAxis.unit})
              </div>
            </div>
          )}
        </div>
      </div>

      {showClassic ? (
        <div className="flex justify-center flex-wrap">
          <ClassicCptPlot
            data={data}
            yAxis={currentYAxis}
            availableChartColumns={xAxisOptions}
            height={height}
            baseFilename={baseFilename}
            fixedDomains={fixedDomains}
          />
        </div>
      ) : (
        <div className="flex justify-center flex-wrap">
          {selectedAxes.map((k) => {
            const xAxis = xAxisOptions.find((c) => c.key === k);

            if (!xAxis) {
              return null;
            }

            return (
              <div key={`${k}-${currentYAxis.key}`}>
                <CptPlot
                  data={data}
                  height={height}
                  width={width}
                  yAxis={currentYAxis}
                  xAxis={xAxis}
                  reverseY={!currentYAxis.increasesUpward}
                  fixedDomain={fixedDomains ? xAxis.fixedDomain : undefined}
                  filename={`${baseFilename}-${xAxis.name}`}
                />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

interface CptPlotProps {
  data: Array<CPTChartRow>;
  xAxis: ChartColumn;
  yAxis: ChartColumn;
  width: number;
  height: number;
  reverseY?: boolean;
  /** Base filename for the SVG/PNG download */
  filename: string;
  /** When set, the x-scale uses this domain instead of the data extent. */
  fixedDomain?: [number, number];
}

function CptPlot({
  height,
  width,
  xAxis,
  yAxis,
  data,
  reverseY = true,
  filename,
  fixedDomain,
}: CptPlotProps) {
  const { t } = useTranslation();

  function render() {
    if (data.length === 0) {
      return null;
    }

    return Plot.plot({
      height,
      width,
      marginRight: 40,
      style: {
        backgroundColor: "white",
        overflow: "visible",
      },
      x: {
        label: `${xAxis.name} (${xAxis.unit})`,
        grid: true,
        domain: fixedDomain,
      },
      y: {
        grid: true,
        reverse: reverseY,
        label: `${yAxis.name} (${yAxis.unit})`,
      },
      marks: [
        Plot.frame(),
        Plot.lineX(data, {
          x: xAxis.key,
          y: yAxis.key,
          filter: (d: CPTChartRow) =>
            d[xAxis.key] != null && d[yAxis.key] != null,
          // Values outside a fixed domain (e.g. qc spikes above 30 MPa)
          // should clip at the frame instead of drawing past the axis.
          clip: fixedDomain !== undefined,
        }),
        Plot.crosshair(data, {
          x: xAxis.key,
          y: yAxis.key,
        }),
        createWatermarkMark(t("chartWatermark"), {
          frameAnchor: "top-right",
          dx: -5,
          dy: 5,
        }),
      ],
    });
  }

  return (
    <PlotFigure
      render={render}
      deps={[data, xAxis, yAxis, width, height, reverseY, fixedDomain, t]}
      filename={filename}
    />
  );
}
