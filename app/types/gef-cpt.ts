import type { GefCptData, GefData } from "@bedrock-engineer/gef-parser";
import type {
  CPTMeasurement,
  Location,
} from "@bedrock-engineer/bro-xml-parser";

/**
 * A CPT loaded from a GEF file. The parsed GEF stays available as `gef` for
 * GEF-specific views (header details, comments, pre-excavation); the
 * measurements are converted to the BRO CPT row shape so the CPT charts work
 * the same for both formats.
 */
export interface GefCPTData {
  dataType: "GEF-CPT";
  gef: GefCptData;
  measurements: Array<CPTMeasurement>;
}

/**
 * GEF CPT column quantity numbers (GEF-CPT-Report spec) and the BRO CPT
 * measurement field holding the same quantity. Quantities without a BRO
 * counterpart (derived values such as unit weight or vertical stress) are not
 * charted.
 */
const QUANTITY_TO_FIELD: Partial<Record<number, keyof CPTMeasurement>> = {
  1: "penetrationLength",
  2: "coneResistance",
  3: "localFriction",
  4: "frictionRatio",
  5: "porePressureU1",
  6: "porePressureU2",
  7: "porePressureU3",
  8: "inclinationResultant",
  9: "inclinationNS",
  10: "inclinationEW",
  11: "depth",
  12: "elapsedTime",
  13: "correctedConeResistance",
  14: "netConeResistance",
  15: "poreRatio",
  21: "inclinationX",
  22: "inclinationY",
  23: "electricalConductivity",
  31: "magneticFieldStrengthX",
  32: "magneticFieldStrengthY",
  33: "magneticFieldStrengthZ",
  34: "magneticFieldStrengthTotal",
  35: "magneticInclination",
  36: "magneticDeclination",
  // Temperature: 39 in the GEF-CPT-Report spec, 129 in the BRO GEF extension
  39: "temperature",
  129: "temperature",
};

function numeric(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Convert GEF CPT rows (keyed by column name) to BRO CPT measurement rows
 * (keyed by quantity). Rows without a penetration length are dropped: every
 * CPT chart plots against depth.
 */
function toCptMeasurements(gef: GefCptData): Array<CPTMeasurement> {
  const fields: Array<[columnName: string, field: keyof CPTMeasurement]> = [];
  const taken = new Set<keyof CPTMeasurement>();
  for (const column of gef.columnInfo) {
    const field = QUANTITY_TO_FIELD[column.quantityNumber];
    // A field is filled from its first column only (e.g. both 39 and 129)
    if (field !== undefined && !taken.has(field)) {
      fields.push([column.name, field]);
      taken.add(field);
    }
  }

  const lengthColumn = fields.find(
    ([, field]) => field === "penetrationLength",
  )?.[0];
  if (lengthColumn === undefined) {
    return [];
  }

  const measurements: Array<CPTMeasurement> = [];
  for (const row of gef.data) {
    const penetrationLength = numeric(row[lengthColumn]);
    if (penetrationLength === null) {
      continue;
    }
    const measurement: CPTMeasurement = {
      penetrationLength,
      coneResistance: null,
    };
    for (const [columnName, field] of fields) {
      if (field !== "penetrationLength") {
        (measurement as unknown as Record<string, number | null>)[field] =
          numeric(row[columnName]);
      }
    }
    measurements.push(measurement);
  }
  return measurements;
}

/**
 * Parse a GEF file. Only CPTs are supported so far; GEF boreholes and
 * dissipation tests throw "unsupportedGefFileType".
 */
export async function parseGEF(
  text: string,
  filename: string,
): Promise<GefCPTData> {
  // Zod must be configured before gef-parser builds its schemas (see
  // zod-config.ts), and both are split out of the initial bundle.
  await import("~/util/zod-config");
  const { parseGefFile } = await import("@bedrock-engineer/gef-parser");
  let gef: GefData;
  try {
    gef = await parseGefFile(text, filename);
  } catch (error) {
    throw isWasmUnsupportedError(error)
      ? new Error("wasmUnsupported", { cause: error })
      : error;
  }
  if (gef.fileType !== "CPT") {
    throw new Error("unsupportedGefFileType");
  }
  return { dataType: "GEF-CPT", gef, measurements: toCptMeasurements(gef) };
}

/**
 * The gef-parser runs on WebAssembly. Engines that don't honour the CSP
 * 'wasm-unsafe-eval' token (Safari < 16.4, iOS ≤ 15, older in-app WebViews)
 * block its compilation, so every GEF parse fails. Detected here so the user
 * sees "update your browser" instead of a compiler message.
 */
function isWasmUnsupportedError(reason: unknown): boolean {
  if (typeof WebAssembly === "undefined") {
    return true;
  }
  const message =
    reason instanceof Error
      ? `${reason.name}: ${reason.message}`
      : String(reason);
  const haystack = message.toLowerCase();
  return [
    "webassembly",
    "wasm",
    "unsafe-eval",
    "code generation", // Chrome: "Wasm code generation disallowed by embedder"
    "content security policy",
    "compileerror",
  ].some((needle) => haystack.includes(needle));
}

/** True for a GEF file name, which is how uploads are routed to a parser. */
export function isGefFilename(filename: string): boolean {
  return /\.gef$/i.test(filename);
}

/** The file's location in its own coordinate system, when it has one. */
export function getGefLocation(data: GefCPTData): Location | null {
  const location = data.gef.processed.location;
  const epsg = location?.coordinateSystem?.epsg;
  if (
    location?.originalX === undefined ||
    location.originalY === undefined ||
    !epsg
  ) {
    return null;
  }
  return { x: location.originalX, y: location.originalY, epsg };
}

/** Surface elevation and its height system abbreviation (e.g. NAP). */
export function getGefSurfaceLevel(
  data: GefCPTData,
): { value: number; datum: string | null } | null {
  const elevation = data.gef.processed.elevation;
  if (elevation?.surfaceElevation === undefined) {
    return null;
  }
  return {
    value: elevation.surfaceElevation,
    datum: elevation.heightSystem?.code === "31000" ? "NAP" : null,
  };
}

/**
 * Final depth in metres: the end depth the file reports, else the deepest
 * penetration length in its data.
 */
export function getGefFinalDepth(data: GefCPTData): number | null {
  const reported =
    data.gef.processed.measurements.endDepthOfPenetrationTest?.value;
  if (reported !== undefined) {
    return reported;
  }
  let deepest: number | null = null;
  for (const row of data.measurements) {
    if (deepest === null || row.penetrationLength > deepest) {
      deepest = row.penetrationLength;
    }
  }
  return deepest;
}
