import type { TFunction } from "i18next";
import { lazy, memo, Suspense, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  type LoadedData,
  getDissipationTests,
  getRemovedLayers,
  getSurfaceLevel,
  isBHRGData,
  isBHRGTData,
  isAnyCPTData,
  isCPTData,
  isGefFile,
  isGLDData,
  isGMWData,
} from "~/types/bro-data";
import { detectChartAxes } from "~/util/chart-axes";
import { translateGefWarning } from "~/util/gef-warnings";
import {
  CompactBHRGHeader,
  DetailedBHRGHeaders,
} from "./bhr-g/bhr-g-header-items";
import { BHRGPlot } from "./bhr-g/bhr-g-plot";
import { BoreIntervalCoverage } from "./bore-interval-coverage";
import {
  CompactBHRGTHeader,
  DetailedBoreHeaders,
} from "./bhr-gt/bhr-gt-header-items";
import { BHRGTPlot } from "./bhr-gt/bhr-gt-plot";
import { LaboratoryAnalysis } from "./bhr-gt/laboratory-analysis";
import { CompactCptHeader, DetailedCptHeaders } from "./cpt/cpt-header-items";
import { CptPlots } from "./cpt/cpt-plot";
import { DissipationTestPlots } from "./cpt/dissipation-test-plot";
import { RemovedLayersPlot } from "./cpt/removed-layers-plot";
import { GldChart } from "./gld/gld-chart";
import { CompactGldHeader, DetailedGldHeaders } from "./gld/gld-header-items";
import { CompactGmwHeader, DetailedGmwHeaders } from "./gmw/gmw-header-items";
import { GmwSchematic } from "./gmw/gmw-schematic";

// GEF views load with the GEF parser's spec tables, only once a GEF file is open
const GefFileView = lazy(() => import("./gef/gef-file-view"));

function translateWarning(warning: string, t: TFunction): string {
  const parts = warning.split(":");
  const key = parts[0];

  switch (key) {
    case "schemaVersionMismatch": {
      return t("schemaVersionMismatch", {
        expected: parts[1] ?? "?",
        found: parts[2] ?? "?",
      });
    }
    case "unknownNamespace": {
      return t("unknownNamespace", { namespace: parts[1] ?? "?" });
    }
    default: {
      return warning;
    }
  }
}

interface SelectedObjectPanelProps {
  file: LoadedData;
  filename: string;
}

/**
 * The detail view of the selected object: parse warnings plus the
 * type-specific headers, plots, and tables. Memoized so the heavy plot
 * subtrees don't re-render on unrelated App state changes (the pending
 * indicator, failed-files list, etc.); both props have stable identities.
 */
export const SelectedObjectPanel = memo(function SelectedObjectPanel({
  file,
  filename,
}: SelectedObjectPanelProps) {
  const { t } = useTranslation();
  const baseFilename = filename.replace(/\.(xml|gef)$/i, "");

  // Memoized because detectChartAxes maps the measurement rows (adding the
  // derived NAP elevation column); a fresh array every render would remake
  // the plots.
  const chartAxes = useMemo(
    () => (isAnyCPTData(file) ? detectChartAxes(file, t) : null),
    [file, t],
  );

  const warnings = useMemo(
    () =>
      isGefFile(file)
        ? file.gef.warnings.map((warning) => translateGefWarning(warning, t))
        : file.meta.warnings.map((warning) => translateWarning(warning, t)),
    [file, t],
  );

  const cptPlots = chartAxes?.xAxis && chartAxes.yAxis && (
    <CptPlots
      data={chartAxes.data}
      xAxis={chartAxes.xAxis}
      yAxis={chartAxes.yAxis}
      availableChartColumns={chartAxes.availableColumns}
      yAxisOptions={chartAxes.yAxisOptions}
      baseFilename={baseFilename}
    />
  );

  return (
    <div className="space-y-6 max-w-full">
      {warnings.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm">
          <h2 className="text-amber-800 font-semibold mbe-2">
            {t("warning", { count: warnings.length })}
          </h2>

          <ul className="space-y-1">
            {warnings.map((warning, index) => (
              <li key={index} className="text-sm text-amber-700">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      )}

      {isGefFile(file) && (
        <Suspense fallback={null}>
          <GefFileView
            file={file}
            filename={filename}
            baseFilename={baseFilename}
            cptPlots={cptPlots}
          />
        </Suspense>
      )}

      {isCPTData(file) && (
        <>
          <CompactCptHeader filename={filename} data={file} />

          {cptPlots}

          {getRemovedLayers(file).length > 0 && (
            <RemovedLayersPlot
              layers={getRemovedLayers(file)}
              baseFilename={baseFilename}
            />
          )}

          {getDissipationTests(file).length > 0 && (
            <DissipationTestPlots
              tests={getDissipationTests(file)}
              baseFilename={baseFilename}
            />
          )}

          <DetailedCptHeaders data={file} />
        </>
      )}

      {isBHRGTData(file) && (
        <>
          <CompactBHRGTHeader filename={filename} data={file} />
          <BHRGTPlot
            data={file}
            baseFilename={baseFilename}
            analysis={file.boreholeSampleAnalysis}
            groundwaterLevel={file.boring?.groundwaterLevel?.value ?? null}
            surfaceNap={getSurfaceLevel(file)?.value ?? null}
          />
          {file.boreholeSampleAnalysis && (
            <LaboratoryAnalysis
              analysis={file.boreholeSampleAnalysis}
              baseFilename={baseFilename}
            />
          )}
          <BoreIntervalCoverage data={file} baseFilename={baseFilename} />
          <DetailedBoreHeaders data={file} />
        </>
      )}

      {isBHRGData(file) && (
        <>
          <CompactBHRGHeader filename={filename} data={file} />
          <BHRGPlot data={file} baseFilename={baseFilename} />
          <BoreIntervalCoverage data={file} baseFilename={baseFilename} />
          <DetailedBHRGHeaders data={file} />
        </>
      )}

      {isGMWData(file) && (
        <>
          <CompactGmwHeader filename={filename} data={file} />
          <GmwSchematic data={file} baseFilename={baseFilename} />
          <DetailedGmwHeaders data={file} />
        </>
      )}

      {isGLDData(file) && (
        <>
          <CompactGldHeader filename={filename} data={file} />
          <GldChart
            observations={file.observation}
            baseFilename={baseFilename}
          />
          <DetailedGldHeaders data={file} />
        </>
      )}
    </div>
  );
});
