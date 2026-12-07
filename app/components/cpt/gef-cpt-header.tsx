import { useTranslation } from "react-i18next";
import {
  getFinalDepth,
  getLocation,
  getSurfaceLevel,
  getVerticalDatum,
} from "~/types/bro-data";
import type { GefCPTData } from "~/types/gef-cpt";
import {
  CompactHeaderWrapper,
  DepthRow,
  FilenameRow,
  HeaderColumn,
  HeaderRow,
  LocationDisplay,
  SurfaceLevelRow,
} from "~/components/compact-header-parts";

interface CompactGefCptHeaderProps {
  filename: string;
  data: GefCPTData;
}

/** Summary header of a CPT loaded from a GEF file. */
export function CompactGefCptHeader({
  filename,
  data,
}: CompactGefCptHeaderProps) {
  const { t } = useTranslation();
  const { processed } = data.gef;

  return (
    <CompactHeaderWrapper testId={processed.testId ?? null}>
      <HeaderColumn>
        <FilenameRow filename={filename} />
        <HeaderRow
          label={t("projectId")}
          value={processed.projectId}
          copyable
          copyField="project_id"
        />
        <HeaderRow label={t("company")} value={processed.company?.name} />
        <HeaderRow label={t("startDate")} value={processed.startDate} />
        <HeaderRow
          label={t("dataType")}
          value={`${t("conePenetrationTest")}, GEF`}
        />
      </HeaderColumn>

      <HeaderColumn>
        <LocationDisplay location={getLocation(data)} />
        <SurfaceLevelRow
          offset={getSurfaceLevel(data)}
          datum={getVerticalDatum(data)}
        />
        <DepthRow label={t("finalDepth")} depth={getFinalDepth(data)} />
      </HeaderColumn>
    </CompactHeaderWrapper>
  );
}
