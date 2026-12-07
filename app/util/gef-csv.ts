import { csvFormat } from "d3-dsv";
import type { GefFile } from "~/types/gef";
import { downloadFile } from "./download";

/**
 * The file's data as CSV: the measurement rows of a CPT or dissipation test,
 * or the layers of a borehole.
 */
function gefToCsv(file: GefFile): string {
  switch (file.dataType) {
    // The parsed rows: the file's columns plus the parser's computed depths
    case "GEF-CPT": {
      return csvFormat(file.gef.data);
    }
    case "GEF-DISS": {
      return csvFormat(file.gef.data);
    }
    case "GEF-BORE": {
      return csvFormat(
        file.gef.layers.map((layer) => ({
          depthTop: layer.depthTop,
          depthBottom: layer.depthBottom,
          soilCode: layer.soilCode,
          soilText: layer.soilText,
          additionalCodes: layer.additionalCodes.join(" "),
          description: layer.description ?? "",
          sandMedian: layer.sandMedian ?? "",
          gravelMedian: layer.gravelMedian ?? "",
          clayPercent: layer.clayPercent ?? "",
          siltPercent: layer.siltPercent ?? "",
          sandPercent: layer.sandPercent ?? "",
          gravelPercent: layer.gravelPercent ?? "",
          organicPercent: layer.organicPercent ?? "",
        })),
      );
    }
  }
}

/** Download a GEF file's data as `<name>.csv` */
export function downloadGefCsv(file: GefFile, filename: string): void {
  downloadFile(
    gefToCsv(file),
    filename.replace(/\.gef$/i, "") + ".csv",
    "text/csv;charset=utf-8",
  );
}
