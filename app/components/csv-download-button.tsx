import { DownloadIcon } from "lucide-react";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import type { FileType } from "~/types/bro-data";
import { analytics } from "~/util/analytics";
import { downloadFile } from "~/util/download";

interface CsvDownloadButtonProps {
  /** The loaded file's name; the download is `<name>.csv` */
  filename: string;
  fileType: FileType;
  /** Builds the CSV; only called on press */
  getCsv: () => string;
}

/** Downloads an object's data table as CSV */
export function CsvDownloadButton({
  filename,
  fileType,
  getCsv,
}: CsvDownloadButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      className="button"
      onPress={() => {
        downloadFile(
          getCsv(),
          filename.replace(/\.(xml|gef)$/i, "") + ".csv",
          "text/csv;charset=utf-8",
        );
        analytics.capture("csv_downloaded", { file_type: fileType });
      }}
    >
      {t("downloadCsv")} <DownloadIcon size={14} aria-hidden />
    </Button>
  );
}
