import { UploadIcon } from "lucide-react";
import { useId } from "react";
import { Button, FileTrigger } from "react-aria-components";
import { useTranslation } from "react-i18next";

interface UploadCardProps {
  isPending: boolean;
  onFiles: (files: FileList | null) => void;
  onLoadSamples: () => void;
}

/** The file picker, sample-files link, and supported-types note. */
export function UploadCard({
  isPending,
  onFiles,
  onLoadSamples,
}: UploadCardProps) {
  const { t } = useTranslation();
  const supportedTypesId = useId();

  return (
    <div className="mbe-8">
      <FileTrigger
        acceptedFileTypes={[".xml", ".XML", ".gef", ".GEF"]}
        allowsMultiple
        onSelect={onFiles}
      >
        <Button
          isPending={isPending}
          aria-describedby={supportedTypesId}
          className="cta-button w-full"
        >
          {isPending ? (
            <>
              {t("processingFiles")}{" "}
              {/* Spin the wrapper: an HTML box gets a GPU layer, an <svg> may not */}
              <span aria-hidden="true" className="inline-block animate-spin">
                <svg className="block h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
              </span>
            </>
          ) : (
            <>
              {t("chooseFiles")}
              <UploadIcon size={14} />
            </>
          )}
        </Button>
      </FileTrigger>

      <div className="text-xs mbs-1 text-center">
        <span className=" text-gray-11">{t("or")} </span>
        <Button className="link" onPress={onLoadSamples}>
          {t("loadSampleFiles")}
        </Button>
      </div>

      <p
        id={supportedTypesId}
        className="text-xs mbs-2 text-center text-gray-11"
      >
        {t("supportedTypes")}
      </p>
    </div>
  );
}
