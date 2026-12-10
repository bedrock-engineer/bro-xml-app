import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { HeaderItem, HeaderSection } from "~/types/header-types";
import {
  type CPTData,
  getFinalDepth,
  getLocation,
  getMeasurements,
  getSurfaceLevel,
  getVerticalDatum,
} from "~/types/bro-data";
import {
  codeItem,
  describeCode,
  formatIndication,
  formatMeasure,
  formatQualityClass,
} from "~/util/format";
import { formatDate } from "~/util/format-date";
import { getLocationItems } from "~/util/location-info";
import { getRegistrationItems } from "~/util/registration-info";
import { CardTitle } from "~/components/card";
import {
  BroIdRow,
  BronhouderRow,
  CompactHeaderWrapper,
  DepthRow,
  FilenameRow,
  HeaderColumn,
  HeaderRow,
  LocationDisplay,
  OperatorRow,
  QualityRegimeRow,
  ReportDateRow,
  SurfaceLevelRow,
  WaterLevelRow,
} from "~/components/compact-header-parts";
import { HeaderSections } from "~/components/header-section";
import { CsvDownloadButton } from "~/components/csv-download-button";
import { broToCsv } from "~/util/bro-csv";

interface CompactCptHeaderProps {
  filename: string;
  data: CPTData;
}

export function CompactCptHeader({ filename, data }: CompactCptHeaderProps) {
  const { t } = useTranslation();
  const location = getLocation(data);
  const survey = data.conePenetrometerSurvey;

  return (
    <CompactHeaderWrapper
      testId={data.broId}
      actions={
        <CsvDownloadButton
          filename={filename}
          fileType="CPT"
          getCsv={() => broToCsv(data)}
        />
      }
    >
      {/* Left column - Basic info */}
      <HeaderColumn>
        <FilenameRow filename={filename} />
        <BroIdRow broId={data.broId} />
        <QualityRegimeRow qualityRegime={data.qualityRegime} />
        <BronhouderRow kvkNumber={data.deliveryAccountableParty} />
        <OperatorRow kvkNumber={data.researchOperator} />
        <ReportDateRow date={data.researchReportDate} />
        <HeaderRow label={t("dataType")} value={t("conePenetrationTest")} />
      </HeaderColumn>

      {/* Right column - Location and test info */}
      <HeaderColumn>
        <LocationDisplay location={location} />
        <SurfaceLevelRow
          offset={getSurfaceLevel(data)}
          datum={getVerticalDatum(data)}
        />
        <DepthRow label={t("finalDepth")} depth={getFinalDepth(data)} />
        <WaterLevelRow
          level={data.additionalInvestigation?.groundwaterLevel ?? null}
        />
        <HeaderRow
          label={t("qualityClass")}
          value={formatQualityClass(survey?.qualityClass)}
        />
      </HeaderColumn>
    </CompactHeaderWrapper>
  );
}

/** Columns named in the "available columns" summary */
const SUMMARY_COLUMNS = [
  "coneResistance",
  "localFriction",
  "frictionRatio",
  "porePressureU2",
  "inclinationResultant",
] as const;

function getCptSurveyInfo(data: CPTData, t: TFunction): Array<HeaderItem> {
  const items: Array<HeaderItem> = [];
  const survey = data.conePenetrometerSurvey;
  const predrilledDepth = survey?.trajectory?.predrilledDepth ?? null;
  const finalDepth = survey?.trajectory?.finalDepth ?? null;
  const groundwaterLevel = data.additionalInvestigation?.groundwaterLevel;

  if (data.deliveryContext) {
    items.push(codeItem(t("deliveryContext"), data.deliveryContext));
  }
  if (data.surveyPurpose) {
    items.push(codeItem(t("surveyPurpose"), data.surveyPurpose));
  }
  if (data.cptStandard) {
    items.push(codeItem(t("cptStandard"), data.cptStandard));
  }
  if (survey?.cptMethod) {
    items.push(codeItem(t("cptMethod"), survey.cptMethod));
  }
  if (survey?.qualityClass) {
    items.push({
      label: t("qualityClass"),
      value: formatQualityClass(survey.qualityClass),
      description: describeCode(survey.qualityClass),
    });
  }
  if (predrilledDepth !== null) {
    items.push({
      label: t("predrilledDepth"),
      value: formatMeasure(predrilledDepth, 2),
    });
  }
  if (finalDepth !== null) {
    items.push({
      label: t("finalDepth"),
      value: formatMeasure(finalDepth, 2),
    });
  }
  if (groundwaterLevel != null) {
    items.push({
      label: t("waterLevel"),
      value: formatMeasure(groundwaterLevel, 2),
    });
  }
  if (survey?.stopCriterion) {
    items.push(codeItem(t("stopCriterion"), survey.stopCriterion));
  }
  if (survey?.dissipationTestPerformed != null) {
    items.push({
      label: t("dissipationTest"),
      value: formatIndication(survey.dissipationTestPerformed, t),
    });
  }
  if (survey?.sensorAzimuth != null) {
    items.push({
      label: t("sensorAzimuth"),
      value: formatMeasure(survey.sensorAzimuth),
    });
  }
  if (data.additionalInvestigationPerformed != null) {
    items.push({
      label: t("additionalInvestigationPerformed"),
      value: formatIndication(data.additionalInvestigationPerformed, t),
    });
  }
  if (data.additionalInvestigation?.investigationDate) {
    items.push({
      label: t("investigationDate"),
      value: formatDate(data.additionalInvestigation.investigationDate),
    });
  }
  if (data.additionalInvestigation?.conditions) {
    items.push({
      label: t("investigationConditions"),
      value: data.additionalInvestigation.conditions,
    });
  }
  if (data.additionalInvestigation?.surfaceDescription) {
    items.push({
      label: t("surfaceDescription"),
      value: data.additionalInvestigation.surfaceDescription,
    });
  }

  return items;
}

function getCptLocationInfo(data: CPTData, t: TFunction): Array<HeaderItem> {
  return getLocationItems(data, t);
}

function getCptEquipmentInfo(data: CPTData, t: TFunction): Array<HeaderItem> {
  const items: Array<HeaderItem> = [];
  const cone = data.conePenetrometerSurvey?.conePenetrometer;

  if (!cone) {
    return items;
  }

  if (cone.description) {
    items.push({ label: t("description"), value: cone.description });
  }
  if (cone.conePenetrometerType) {
    items.push({ label: t("cptType"), value: cone.conePenetrometerType });
  }
  if (cone.coneSurfaceArea !== null) {
    items.push({
      label: t("coneSurfaceArea"),
      value: formatMeasure(cone.coneSurfaceArea),
    });
  }
  if (cone.coneDiameter !== null) {
    items.push({
      label: t("coneDiameter"),
      value: formatMeasure(cone.coneDiameter),
    });
  }
  if (cone.coneSurfaceQuotient !== null) {
    items.push({
      label: t("coneSurfaceQuotient"),
      value: formatMeasure(cone.coneSurfaceQuotient, 3),
    });
  }
  if (cone.coneToFrictionSleeveDistance !== null) {
    items.push({
      label: t("coneToFrictionSleeveDistance"),
      value: formatMeasure(cone.coneToFrictionSleeveDistance),
    });
  }
  if (cone.frictionSleeveSurfaceArea !== null) {
    items.push({
      label: t("frictionSleeveSurfaceArea"),
      value: formatMeasure(cone.frictionSleeveSurfaceArea),
    });
  }
  if (cone.frictionSleeveSurfaceQuotient !== null) {
    items.push({
      label: t("frictionSleeveSurfaceQuotient"),
      value: formatMeasure(cone.frictionSleeveSurfaceQuotient, 3),
    });
  }

  return items;
}

function getZeroLoadMeasurements(
  data: CPTData,
  t: TFunction,
): Array<HeaderItem> {
  const items: Array<HeaderItem> = [];
  const zlm =
    data.conePenetrometerSurvey?.conePenetrometer?.zeroLoadMeasurement;

  if (!zlm) {
    return items;
  }

  const zlmKeys = [
    "coneResistanceBefore",
    "coneResistanceAfter",
    "localFrictionBefore",
    "localFrictionAfter",
    "electricalConductivityBefore",
    "electricalConductivityAfter",
    "porePressureU1Before",
    "porePressureU1After",
    "porePressureU2Before",
    "porePressureU2After",
    "porePressureU3Before",
    "porePressureU3After",
    "inclinationEWBefore",
    "inclinationEWAfter",
    "inclinationNSBefore",
    "inclinationNSAfter",
    "inclinationResultantBefore",
    "inclinationResultantAfter",
  ] as const;

  for (const key of zlmKeys) {
    const value = zlm[key];
    if (value !== null) {
      items.push({
        label: t(key),
        value: formatMeasure(value, 4),
      });
    }
  }

  return items;
}

function getProcessingInfo(data: CPTData, t: TFunction): Array<HeaderItem> {
  const items: Array<HeaderItem> = [];
  const survey = data.conePenetrometerSurvey;
  const procedure = survey?.procedure;

  if (survey?.finalProcessingDate) {
    items.push({
      label: t("finalProcessingDate"),
      value: formatDate(survey.finalProcessingDate),
    });
  }
  if (procedure?.signalProcessingPerformed) {
    items.push({
      label: t("signalProcessingPerformed"),
      value: formatIndication(procedure.signalProcessingPerformed, t),
    });
  }
  if (procedure?.interruptionProcessingPerformed) {
    items.push({
      label: t("interruptionProcessingPerformed"),
      value: formatIndication(procedure.interruptionProcessingPerformed, t),
    });
  }
  if (procedure?.expertCorrectionPerformed) {
    items.push({
      label: t("expertCorrectionPerformed"),
      value: formatIndication(procedure.expertCorrectionPerformed, t),
    });
  }

  return items;
}

function getMeasurementInfo(data: CPTData, t: TFunction): Array<HeaderItem> {
  const measurements = getMeasurements(data);
  const test = data.conePenetrometerSurvey?.conePenetrationTest;
  const items: Array<HeaderItem> = [
    {
      label: t("numberOfMeasurements"),
      value: measurements.length,
    },
  ];

  if (test?.phenomenonTime) {
    items.push({
      label: t("measurementStartTime"),
      value: formatDate(test.phenomenonTime),
    });
  }
  if (test?.resultTime) {
    items.push({
      label: t("resultTime"),
      value: formatDate(test.resultTime),
    });
  }

  if (measurements.length > 0) {
    const firstRow = measurements[0];
    const lastRow = measurements.at(-1);

    items.push({
      label: t("depthRange"),
      value: `${firstRow?.penetrationLength.toFixed(2)} - ${lastRow?.penetrationLength.toFixed(2)} m`,
    });

    // The main columns present, by name
    const availableColumns = SUMMARY_COLUMNS.filter(
      (key) => firstRow?.[key] !== undefined,
    ).map((key) => t(`cptColumn.${key}`));

    if (availableColumns.length > 0) {
      items.push({
        label: t("availableColumns"),
        value: availableColumns.join(", "),
      });
    }
  }

  return items;
}

interface DetailedCptHeadersProps {
  data: CPTData;
}

export function DetailedCptHeaders({ data }: DetailedCptHeadersProps) {
  const { t } = useTranslation();

  const sections: Array<HeaderSection> = [
    {
      id: "survey",
      title: t("surveyInformation"),
      items: getCptSurveyInfo(data, t),
    },
    {
      id: "location",
      title: t("locationInformation"),
      items: getCptLocationInfo(data, t),
    },
    {
      id: "equipment",
      title: t("equipmentSpecifications"),
      items: getCptEquipmentInfo(data, t),
    },
    {
      id: "processing",
      title: t("processingInformation"),
      items: getProcessingInfo(data, t),
    },
    {
      id: "zero_load",
      title: t("zeroLoadMeasurements"),
      items: getZeroLoadMeasurements(data, t),
    },
    {
      id: "measurements",
      title: t("measurementData"),
      items: getMeasurementInfo(data, t),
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
