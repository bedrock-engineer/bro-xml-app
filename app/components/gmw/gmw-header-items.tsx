import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import {
  type GMWData,
  type GMWMonitoringTube,
  getLocation,
  getSurfaceLevel,
  getVerticalDatum,
} from "~/types/bro-data";
import type { HeaderItem, HeaderSection } from "~/types/header-types";
import {
  codeItem,
  describeCode,
  formatCode,
  formatIndication,
  formatMeasure,
} from "~/util/format";
import { formatDate } from "~/util/format-date";
import { getLocationItems } from "~/util/location-info";
import { getRegistrationItems } from "~/util/registration-info";
import { CardTitle } from "~/components/card";
import {
  BroIdRow,
  BronhouderRow,
  CompactHeaderWrapper,
  FilenameRow,
  HeaderColumn,
  HeaderRow,
  LocationDisplay,
  QualityRegimeRow,
  SurfaceLevelRow,
} from "~/components/compact-header-parts";
import { HeaderSections } from "~/components/header-section";

interface CompactGmwHeaderProps {
  filename: string;
  data: GMWData;
}

export function CompactGmwHeader({ filename, data }: CompactGmwHeaderProps) {
  const { t } = useTranslation();

  return (
    <CompactHeaderWrapper testId={data.broId}>
      {/* Left column - Basic info */}
      <HeaderColumn>
        <FilenameRow filename={filename} />
        <BroIdRow broId={data.broId} />
        <QualityRegimeRow qualityRegime={data.qualityRegime} />
        <BronhouderRow kvkNumber={data.deliveryAccountableParty} />
        <HeaderRow
          label={t("dataType")}
          value={t("groundwaterMonitoringWell")}
        />
        <HeaderRow label={t("wellCode")} value={data.wellCode} />
        {data.removed === true && (
          <>
            <dt className="text-gray-11">{t("wellRemoved")}</dt>
            <dd className="font-semibold text-red-700">
              {formatIndication(true, t)}
              {data.wellHistory?.wellRemovalDate &&
                ` (${formatDate(data.wellHistory.wellRemovalDate)})`}
            </dd>
          </>
        )}
      </HeaderColumn>

      {/* Right column - Location and well info */}
      <HeaderColumn>
        <LocationDisplay location={getLocation(data)} />
        <SurfaceLevelRow
          offset={getSurfaceLevel(data)}
          datum={getVerticalDatum(data)}
        />
        <HeaderRow
          label={t("numberOfMonitoringTubes")}
          value={data.numberOfMonitoringTubes}
        />
        <HeaderRow
          label={t("wellConstructionDate")}
          value={
            data.wellHistory?.wellConstructionDate
              ? formatDate(data.wellHistory.wellConstructionDate)
              : null
          }
        />
      </HeaderColumn>
    </CompactHeaderWrapper>
  );
}

function getWellInfo(data: GMWData, t: TFunction): Array<HeaderItem> {
  const items: Array<HeaderItem> = [];

  if (data.deliveryContext) {
    items.push(codeItem(t("deliveryContext"), data.deliveryContext));
  }
  if (data.constructionStandard) {
    items.push(codeItem(t("constructionStandard"), data.constructionStandard));
  }
  if (data.initialFunction) {
    items.push(codeItem(t("initialFunction"), data.initialFunction));
  }
  if (data.wellStability) {
    items.push(codeItem(t("wellStability"), data.wellStability));
  }
  if (data.wellHeadProtector) {
    items.push(codeItem(t("wellHeadProtector"), data.wellHeadProtector));
  }
  if (data.groundLevelStable !== null) {
    items.push({
      label: t("groundLevelStable"),
      value: formatIndication(data.groundLevelStable, t),
    });
  }
  if (data.wellHistory?.wellConstructionDate) {
    items.push({
      label: t("wellConstructionDate"),
      value: formatDate(data.wellHistory.wellConstructionDate),
    });
  }
  if (data.wellHistory?.wellRemovalDate) {
    items.push({
      label: t("wellRemovalDate"),
      value: formatDate(data.wellHistory.wellRemovalDate),
    });
  }
  if (data.nitgCode) {
    items.push({ label: t("nitgCode"), value: data.nitgCode });
  }
  if (data.owner) {
    items.push({ label: t("owner"), value: data.owner });
  }
  if (data.maintenanceResponsibleParty) {
    items.push({
      label: t("maintenanceParty"),
      value: data.maintenanceResponsibleParty,
    });
  }
  if (data.removed !== null) {
    items.push({
      label: t("wellRemoved"),
      value: formatIndication(data.removed, t),
    });
  }
  if (data.withPrehistory !== null) {
    items.push({
      label: t("withPrehistory"),
      value: formatIndication(data.withPrehistory, t),
    });
  }
  if (data.isAbroad !== null) {
    items.push({
      label: t("isAbroad"),
      value: formatIndication(data.isAbroad, t),
    });
  }
  if (data.geometricDataPubliclyAvailable !== null) {
    items.push({
      label: t("geometricDataPubliclyAvailable"),
      value: formatIndication(data.geometricDataPubliclyAvailable, t),
    });
  }

  // Dated well events (e.g. "buis ingekort", "put verwijderd")
  for (const event of data.wellHistory?.intermediateEvent ?? []) {
    if (event.eventName && event.eventDate) {
      items.push({
        label: formatCode(event.eventName) ?? event.eventName.code,
        value: formatDate(event.eventDate),
        description: describeCode(event.eventName),
      });
    }
  }

  // BRO IDs of surveys performed in this well (CPTs, boreholes)
  const relatedSurveys = data.survey.flatMap((survey) =>
    [
      survey.boreholeResearch?.broId,
      survey.geotechnicalCPTSurvey?.broId,
    ].filter((broId): broId is string => broId != null),
  );
  if (relatedSurveys.length > 0) {
    items.push({
      label: t("relatedSurveys"),
      value: relatedSurveys.join(", "),
    });
  }

  return items;
}

/** One summary row per monitoring tube: screen interval, diameter and material. */
function describeTube(tube: GMWMonitoringTube, t: TFunction): HeaderItem {
  const parts: Array<string> = [];
  const screenTop = tube.screen?.screenTopPosition ?? null;
  const screenBottom = tube.screen?.screenBottomPosition ?? null;
  if (screenTop !== null && screenBottom !== null) {
    parts.push(
      `${t("screen")} ${screenTop.value.toFixed(2)} – ${formatMeasure(screenBottom, 2)} NAP`,
    );
  }
  if (tube.tubeTopDiameter !== null) {
    parts.push(`Ø ${formatMeasure(tube.tubeTopDiameter)}`);
  }
  const material = formatCode(tube.materialUsed?.tubeMaterial);
  if (material) {
    parts.push(material);
  }
  const tubeType = formatCode(tube.tubeType);
  if (tubeType) {
    parts.push(tubeType);
  }
  const tubeStatus = formatCode(tube.tubeStatus);
  if (tubeStatus) {
    parts.push(tubeStatus);
  }
  if (tube.tubeInUse === "nee") {
    parts.push(t("notInUse"));
  }
  if (tube.artesianWellCapPresent === "ja") {
    parts.push(t("artesianWellCap"));
  }
  if (tube.sedimentSumpPresent === "ja") {
    const length = tube.sedimentSump?.sedimentSumpLength;
    parts.push(
      length == null
        ? t("sedimentSumpPart")
        : `${t("sedimentSumpPart")} ${formatMeasure(length)}`,
    );
  }
  if (tube.numberOfGeoOhmCables !== null && tube.numberOfGeoOhmCables > 0) {
    parts.push(`${tube.numberOfGeoOhmCables} ${t("geoOhmCables")}`);
  }

  return {
    label: `${t("tube")} ${tube.tubeNumber ?? "?"}`,
    value: parts.length > 0 ? parts.join(" · ") : "—",
  };
}

function getTubeInfo(data: GMWData, t: TFunction): Array<HeaderItem> {
  return data.monitoringTube.map((tube) => describeTube(tube, t));
}

interface DetailedGmwHeadersProps {
  data: GMWData;
}

export function DetailedGmwHeaders({ data }: DetailedGmwHeadersProps) {
  const { t } = useTranslation();

  const sections: Array<HeaderSection> = [
    {
      id: "well",
      title: t("wellInformation"),
      items: getWellInfo(data, t),
    },
    {
      id: "location",
      title: t("locationInformation"),
      items: getLocationItems(data, t),
    },
    {
      id: "tubes",
      title: t("monitoringTubes"),
      items: getTubeInfo(data, t),
    },
    {
      id: "registration",
      title: t("registrationInformation"),
      items: getRegistrationItems(data, t),
    },
  ].filter((section) => section.items.length > 0);

  return (
    <div className="space-y-2">
      <CardTitle>{t("technicalDetails")}</CardTitle>
      <HeaderSections sections={sections} />
    </div>
  );
}
