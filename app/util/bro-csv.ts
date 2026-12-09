import { csvFormat } from "d3-dsv";
import {
  type BHRGData,
  type BHRGTData,
  type CPTData,
  type GLDData,
  getMeasurements,
} from "~/types/bro-data";

/** The BRO types with a table worth exporting; a GMW is metadata only. */
export type CsvBROData = CPTData | BHRGTData | BHRGData | GLDData;

type Cell = string | number | boolean;
type Row = Record<string, Cell>;

/**
 * The object's data as CSV, one row per measurement, layer or observation
 * point. Values are the BRO codes and numbers as registered.
 */
export function broToCsv(data: CsvBROData): string {
  switch (data.dataType) {
    case "CPT": {
      return csvFormat(getMeasurements(data).map((row) => flattenRow(row)));
    }
    case "BHR-GT":
    case "BHR-G": {
      const logs = data.boreholeSampleDescription?.descriptiveBoreholeLog ?? [];
      // Most boreholes have one log; only number them when there are more.
      const multipleLogs = logs.length > 1;
      return csvFormat(
        logs.flatMap((log, index) =>
          log.layer.map((layer) =>
            flattenRow(layer, multipleLogs ? { log: index + 1 } : {}),
          ),
        ),
      );
    }
    case "GLD": {
      return csvFormat(
        data.observation.flatMap((observation, index) =>
          observation.points.map((point) =>
            flattenRow(point, {
              observation: index + 1,
              ...(observation.observationType
                ? { observationType: observation.observationType }
                : {}),
            }),
          ),
        ),
      );
    }
  }
}

/**
 * Flatten a parsed record into one CSV row. Nested fields get dotted column
 * names, a measure puts its unit in the column name (`upperBoundary (m)`),
 * a coded value keeps only its code (the codeSpace is the same throughout),
 * lists of codes are joined, and lists of records are numbered
 * (`thinStratum[1].…`). Absent values are left out, so columns that are empty
 * throughout don't appear at all.
 */
function flattenRow(record: object, leading: Row = {}): Row {
  const row: Row = { ...leading };
  flattenInto(record, "", row);
  return row;
}

function flattenInto(input: unknown, key: string, row: Row): void {
  const value = unwrapCode(input);
  if (value === null || value === undefined) {
    return;
  }
  if (value instanceof Date) {
    row[key] = value.toISOString();
    return;
  }
  if (isMeasure(value)) {
    row[`${key} (${value.uom})`] = value.value;
    return;
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => unwrapCode(item));
    if (items.every((item) => typeof item !== "object" || item === null)) {
      if (items.length > 0) {
        row[key] = items.join("; ");
      }
      return;
    }
    for (const [index, item] of items.entries()) {
      flattenInto(item, `${key}[${index + 1}]`, row);
    }
    return;
  }
  if (typeof value === "object") {
    for (const [childKey, child] of Object.entries(value)) {
      flattenInto(child, key ? `${key}.${childKey}` : childKey, row);
    }
    return;
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    row[key] = value;
  }
}

/** A `{ code, codeSpace }` reference code as its bare code */
function unwrapCode(value: unknown): unknown {
  return typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "codeSpace" in value &&
    Object.keys(value).length === 2
    ? value.code
    : value;
}

function isMeasure(value: unknown): value is { value: number; uom: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.keys(value).length === 2 &&
    "value" in value &&
    "uom" in value &&
    typeof value.value === "number" &&
    typeof value.uom === "string"
  );
}
