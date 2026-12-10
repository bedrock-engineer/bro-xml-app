import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { GLDObservation } from "~/types/bro-data";
import type { TranslateFunction } from "~/util/plot-config";
import { Card, CardTitle } from "~/components/card";
import { PlotDownloadButtons } from "~/components/plot-download-buttons";
import { PlotFigure } from "~/components/plot-figure";
import { buildGldChart } from "./gld-chart-render";

interface GldChartProps {
  observations: Array<GLDObservation>;
  baseFilename: string;
  height?: number;
}

export function GldChart({
  observations,
  baseFilename,
  height = 420,
}: GldChartProps) {
  const { t } = useTranslation();
  const measureRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);

  // The time axis benefits from all available width, so the chart tracks its
  // container rather than using a fixed size like the depth-axis bore plots.
  useEffect(() => {
    const element = measureRef.current;
    if (element === null) {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const measured = entries[0]?.contentRect.width;
      if (measured) {
        setWidth(Math.max(320, Math.floor(measured)));
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  function render() {
    const plot = buildGldChart({
      observations,
      t: t as TranslateFunction,
      width,
      height,
    });
    return plot;
  }

  return (
    <Card>
      <CardTitle>{t("groundwaterLevel")}</CardTitle>
      <div ref={measureRef} className="w-full">
        <PlotFigure
          render={render}
          deps={[observations, width, height, t]}
          containerRef={plotRef}
        />
      </div>
      <PlotDownloadButtons
        containerRef={plotRef}
        filename={`${baseFilename}-grondwaterstand`}
      />
    </Card>
  );
}
