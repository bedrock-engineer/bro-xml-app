import { usePostHog } from "@posthog/react";
import type { Feature, FeatureCollection } from "geojson";
import { DownloadIcon } from "lucide-react";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import type { LoadedData } from "~/types/bro-data";
import {
  getBroId,
  getFileType,
  getFinalDepth,
  getFormat,
  getLocation,
  getQualityRegime,
  getReportDate,
  getSurfaceLevel,
  getVerticalDatum,
} from "~/types/bro-data";
import { toWgs84 } from "~/util/coordinates";
import { downloadFile } from "~/util/download";
import { formatDate } from "~/util/format-date";

function createGeoJSON(broData: Record<string, LoadedData>): FeatureCollection {
  const features: Array<Feature> = [];

  for (const [filename, data] of Object.entries(broData)) {
    const location = getLocation(data);
    if (!location) {
      continue;
    }

    const wgs84 = toWgs84(location);
    if (!wgs84) {
      continue;
    }
    const finalDepth = getFinalDepth(data)?.value ?? null;
    const reportDate = getReportDate(data);

    features.push({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [wgs84.lon, wgs84.lat],
      },
      properties: {
        filename,
        broId: getBroId(data),
        format: getFormat(data),
        fileType: getFileType(data),
        qualityRegime: getQualityRegime(data),
        reportDate: reportDate ? formatDate(reportDate) : null,
        surfaceElevation: getSurfaceLevel(data)?.value ?? null,
        verticalDatum: getVerticalDatum(data),
        coordinateSystem: location.epsg,
        easting: location.x,
        northing: location.y,
        finalDepth,
      },
    });
  }

  return {
    type: "FeatureCollection" as const,
    features,
  };
}

function downloadAsGeoJSON(broData: Record<string, LoadedData>) {
  const geojson = createGeoJSON(broData);
  const geojsonString = JSON.stringify(geojson, null, 2);
  downloadFile(geojsonString, "bro-locations.geojson", "application/geo+json");
}

interface DownloadGeoJSONButtonProps {
  broData: Record<string, LoadedData>;
}

export function DownloadGeoJSONButton({ broData }: DownloadGeoJSONButtonProps) {
  const { t } = useTranslation();
  const posthog = usePostHog();

  return (
    <Button
      className="button mbs-2 ms-auto"
      onPress={() => {
        downloadAsGeoJSON(broData);
        const files = Object.values(broData);
        posthog.capture("locations_geojson_downloaded", {
          file_count: files.length,
          location_count: createGeoJSON(broData).features.length,
          file_types: [...new Set(files.map((file) => getFileType(file)))],
        });
      }}
      isDisabled={Object.keys(broData).length === 0}
    >
      {t("downloadLocationsGeoJson")} <DownloadIcon size={14} />{" "}
    </Button>
  );
}
