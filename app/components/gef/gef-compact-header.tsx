import { usePostHog } from "@posthog/react";
import { DownloadIcon } from "lucide-react";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import {
  CompactHeaderWrapper,
  DepthRow,
  FilenameRow,
  HeaderColumn,
  HeaderRow,
  LocationDisplay,
  SurfaceLevelRow,
} from "~/components/compact-header-parts";
import {
  getFinalDepth,
  getFileType,
  getLocation,
  getSurfaceLevel,
  getVerticalDatum,
} from "~/types/bro-data";
import type { GefFile } from "~/types/gef";
import { downloadGefCsv } from "~/util/gef-csv";

interface CompactGefHeaderProps {
  filename: string;
  file: GefFile;
}

/** Summary header of a GEF file, with its data as CSV download. */
export function CompactGefHeader({ filename, file }: CompactGefHeaderProps) {
  const { t } = useTranslation();
  const posthog = usePostHog();
  const { processed } = file.gef;

  const dataType = {
    "GEF-CPT": t("conePenetrationTest"),
    "GEF-BORE": t("borehole"),
    "GEF-DISS": t("dissipationTest"),
  }[file.dataType];

  return (
    <CompactHeaderWrapper
      testId={processed.testId ?? null}
      actions={
        <Button
          className="button"
          onPress={() => {
            downloadGefCsv(file, filename);
            posthog.capture("csv_downloaded", {
              file_type: getFileType(file),
            });
          }}
        >
          {t("downloadCsv")} <DownloadIcon size={14} aria-hidden />
        </Button>
      }
    >
      <HeaderColumn>
        <FilenameRow filename={filename} />
        <HeaderRow
          label={t("projectId")}
          value={processed.projectId}
          copyable
          copyField="project_id"
        />
        <HeaderRow label={t("company")} value={processed.company?.name} />
        <HeaderRow
          label={t("startDate")}
          value={
            [processed.startDate, processed.startTime]
              .filter(Boolean)
              .join(" ") || null
          }
        />
        <HeaderRow label={t("dataType")} value={`${dataType}, GEF`} />
        <TypeSpecificRows file={file} />
      </HeaderColumn>

      <HeaderColumn>
        <LocationDisplay location={getLocation(file)} />
        <SurfaceLevelRow
          offset={getSurfaceLevel(file)}
          datum={getVerticalDatum(file)}
        />
        <DepthRow label={t("finalDepth")} depth={getFinalDepth(file)} />
      </HeaderColumn>
    </CompactHeaderWrapper>
  );
}

function TypeSpecificRows({ file }: { file: GefFile }) {
  const { t } = useTranslation();

  switch (file.dataType) {
    case "GEF-CPT": {
      // Usually dissipation tests, as separate GEF files
      const linkedFiles = file.gef.headers.CHILD?.length ?? 0;
      return (
        <HeaderRow
          label={t("childGefFiles")}
          value={linkedFiles > 0 ? linkedFiles : null}
        />
      );
    }
    case "GEF-BORE": {
      const { texts } = file.gef.processed;
      return (
        <>
          <HeaderRow
            label={t("placeName")}
            value={texts.plaatsUitvoering?.value}
          />
          <HeaderRow
            label={t("drillingCompany")}
            value={texts.boorfirma?.value}
          />
        </>
      );
    }
    case "GEF-DISS": {
      return (
        <>
          <HeaderRow
            label={t("parentCpt")}
            value={file.gef.processed.parent?.reference}
          />
          <DepthRow
            label={t("dissipationDepth")}
            depth={file.test.penetrationLength}
          />
        </>
      );
    }
  }
}
