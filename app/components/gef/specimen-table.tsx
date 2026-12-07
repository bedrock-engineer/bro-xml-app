import type { BoreSpecimen } from "@bedrock-engineer/gef-parser";
import {
  formatSpecimenCode,
  SPECIMEN_CODES,
} from "@bedrock-engineer/gef-parser/bore";
import { useTranslation } from "react-i18next";
import { Card, CardTitle } from "~/components/card";
import { useLocale } from "~/site/use-site";

interface SpecimenTableProps {
  specimens: Array<BoreSpecimen>;
}

const th = "py-2 px-2 text-gray-500 font-medium";
const td = "py-2 px-2";

/** Samples taken from a GEF borehole */
export function SpecimenTable({ specimens }: SpecimenTableProps) {
  const { t } = useTranslation();
  const locale = useLocale();

  if (specimens.length === 0) {
    return null;
  }

  // GEF stores sample remarks once for the whole file
  const remarks = specimens[0]?.remarks ?? [];

  const code = (value: string | undefined, list: keyof typeof SPECIMEN_CODES) =>
    formatSpecimenCode(value, SPECIMEN_CODES[list], locale) ?? "–";

  return (
    <Card>
      <CardTitle>{t("specimensCount", { count: specimens.length })}</CardTitle>

      {remarks.length > 0 && (
        <ul className="mb-4 list-disc list-inside text-sm text-gray-700">
          {remarks.map((remark, index) => (
            <li key={index}>{remark}</li>
          ))}
        </ul>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse tabular-nums">
          <thead>
            <tr className="border-b border-gray-300 text-left">
              <th scope="col" className={th}>
                #
              </th>
              <th scope="col" className={th}>
                {t("code")}
              </th>
              <th scope="col" className={th}>
                {t("depthRange")} (m)
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t("diameterSampleMm")}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t("diameterApparatusMm")}
              </th>
              <th scope="col" className={th}>
                {t("dateTime")}
              </th>
              <th scope="col" className={th}>
                {t("sampleCondition")}
              </th>
              <th scope="col" className={th}>
                {t("apparatusType")}
              </th>
              <th scope="col" className={th}>
                {t("wallMethod")}
              </th>
            </tr>
          </thead>
          <tbody>
            {specimens.map((specimen) => (
              <tr
                key={specimen.specimenNumber}
                className="border-b border-gray-100 last:border-0"
              >
                <td className={td}>{specimen.specimenNumber}</td>
                <td className={td}>{specimen.monstercode ?? "–"}</td>
                <td className={`${td} whitespace-nowrap`}>
                  {specimen.depthTop.toFixed(2)} –{" "}
                  {specimen.depthBottom.toFixed(2)}
                </td>
                <td className={`${td} text-right`}>
                  {specimen.diameterMonster ?? "–"}
                </td>
                <td className={`${td} text-right`}>
                  {specimen.diameterMonstersteekapparaat ?? "–"}
                </td>
                <td className={`${td} whitespace-nowrap`}>
                  {[specimen.monsterdatum, specimen.monstertijd]
                    .filter(Boolean)
                    .join(" ") || "–"}
                </td>
                <td className={td}>
                  {code(specimen.geroerdOngeroerd, "geroerd")}
                </td>
                <td className={td}>
                  {code(specimen.monstersteekapparaat, "monstersteekapparaat")}
                </td>
                <td className={td}>
                  {code(specimen.dikDunwandig, "dikDunwandig")} /{" "}
                  {code(specimen.monstermethode, "monstermethode")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
