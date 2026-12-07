import type { ParticleSizeDistributionDetermination } from "@bedrock-engineer/bro-xml-parser";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { CodeValue } from "~/components/code-value";
import { formatMeasure } from "~/util/format";
import type { TranslateFunction } from "~/util/plot-config";
import { PlotDownloadButtons } from "~/components/plot-download-buttons";
import { PlotFigure } from "~/components/plot-figure";
import { buildParticleSizeDistributionPlot } from "./particle-size-distribution-plot-render";
import {
  codedListRow,
  codedRow,
  measureRow,
  TestConditions,
} from "./test-conditions";

interface ParticleSizeDistributionPlotProps {
  data: ParticleSizeDistributionDetermination;
  baseFilename: string;
}

export function ParticleSizeDistributionPlot({
  data,
  baseFilename,
}: ParticleSizeDistributionPlotProps) {
  const { t } = useTranslation();
  const plotRef = useRef<HTMLDivElement>(null);

  return (
    <div className="border border-gray-200 rounded-sm p-4">
      <h4 className="font-medium mb-3">{t("particleSizeDistribution")}</h4>

      <PlotFigure
        containerRef={plotRef}
        render={() =>
          buildParticleSizeDistributionPlot(data, t as TranslateFunction)
        }
        deps={[data, t]}
      />

      <div className="mt-3 text-sm text-gray-600">
        {data.determinationMethod && (
          <p>
            {t("method")}: <CodeValue coded={data.determinationMethod} />
          </p>
        )}
        {data.fractionSmaller63um !== null && (
          <p>
            {t("finesFraction")} (&lt;63μm):{" "}
            {formatMeasure(data.fractionSmaller63um, 1)}
          </p>
        )}
      </div>

      <TestConditions
        rows={[
          codedRow(t("determinationProcedure"), data.determinationProcedure),
          codedListRow(t("removedMaterial"), data.removedMaterial),
          codedListRow(
            t("performanceIrregularity"),
            data.performanceIrregularity,
          ),
          codedRow(t("fractionDistribution"), data.fractionDistribution),
          codedRow(t("dispersionMethod"), data.dispersionMethod),
          codedRow(
            t("equivalentMassDeterminationMethod"),
            data.equivalentMassDeterminationMethod,
          ),
          measureRow(t("equivalentMass"), data.equivalentMass),
          codedRow(t("usedOpticalModel"), data.usedOpticalModel),
          codedListRow(t("materialIrregularity"), data.materialIrregularity),
        ]}
      />

      <PlotDownloadButtons containerRef={plotRef} filename={baseFilename} />
    </div>
  );
}
