// gef-parser's submodules build zod schemas when they load, so zod must be
// configured first (see zod-config.ts). Keep this import first.
import "~/util/zod-config";
import type { ReactNode } from "react";
import { DissipationTestPlots } from "~/components/cpt/dissipation-test-plot";
import {
  type PreExcavatedLayer,
  RemovedLayersPlot,
} from "~/components/cpt/removed-layers-plot";
import type { GefCPTFile, GefFile } from "~/types/gef";
import { GefBorePlot } from "./gef-bore-plot";
import { CompactGefHeader } from "./gef-compact-header";
import { DetailedGefHeaders } from "./gef-header-items";
import { SpecimenTable } from "./specimen-table";

interface GefFileViewProps {
  file: GefFile;
  filename: string;
  baseFilename: string;
  /** The CPT charts, shared with BRO CPTs */
  cptPlots: ReactNode;
}

const preExcavationCache = new WeakMap<GefCPTFile, Array<PreExcavatedLayer>>();

/** Pre-excavated layers, with a stable identity per file for the plot */
function preExcavatedLayers(file: GefCPTFile): Array<PreExcavatedLayer> {
  let layers = preExcavationCache.get(file);
  if (layers === undefined) {
    layers = file.gef.processed.preExcavationLayers.map((layer, index) => ({
      sequenceNumber: index + 1,
      upperBoundary: layer.depthTop,
      lowerBoundary: layer.depthBottom,
      description: layer.description,
    }));
    preExcavationCache.set(file, layers);
  }
  return layers;
}

/**
 * Detail view of a GEF file. Loaded on demand: it pulls in gef-parser's spec
 * tables, which only matter once a GEF file is open.
 */
export default function GefFileView({
  file,
  filename,
  baseFilename,
  cptPlots,
}: GefFileViewProps) {
  return (
    <>
      <CompactGefHeader filename={filename} file={file} />

      {file.dataType === "GEF-CPT" && (
        <>
          {cptPlots}
          {file.gef.processed.preExcavationLayers.length > 0 && (
            <RemovedLayersPlot
              layers={preExcavatedLayers(file)}
              baseFilename={baseFilename}
            />
          )}
        </>
      )}

      {file.dataType === "GEF-BORE" && (
        <>
          <GefBorePlot
            layers={file.gef.layers}
            specimens={file.gef.processed.specimens}
            groundwaterLevel={
              file.gef.processed.measurements.grondwaterstandTijdensBoren
                ?.value ?? null
            }
            baseFilename={baseFilename}
          />
          <SpecimenTable specimens={file.gef.processed.specimens} />
        </>
      )}

      {file.dataType === "GEF-DISS" && (
        <DissipationTestPlots tests={[file.test]} baseFilename={baseFilename} />
      )}

      <DetailedGefHeaders file={file} />
    </>
  );
}
