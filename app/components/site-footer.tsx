import { InfoIcon, MailIcon, MessageSquareIcon } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { GithubIcon, LinkedinIcon } from "./brand-icons";
import { InstallInstructions } from "./install-instructions";

/** About, contact and disclaimer footer shared by every page. */
export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="mt-8 py-8 border-t border-gray-300 text-sm text-gray-500">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-700 mb-3">{t("about")}</h3>

            <p className="text-sm">{t("appDescription")}</p>

            <p className="text-sm">
              {t("privacyNote")} {t("offlineNote")}{" "}
            </p>

            <p>
              {/* Suspends until the browser is known (it reads the UA) */}
              <Suspense fallback={null}>
                <InstallInstructions />
              </Suspense>
            </p>

            <a
              className="hover:underline flex gap-1 items-center text-md mt-2"
              href="https://bedrock.engineer"
              style={{
                color: "hsl(110 3% 53%)",
                fontFamily: "var(--font-condensed)",
              }}
            >
              <img
                src="/bedrock.svg"
                width="16px"
                height="16px"
                alt="Bedrock.engineer logo"
              />
              Bedrock.engineer
            </a>

            <a
              className="text-blue-400 hover:underline flex gap-1 items-center text-sm mt-2"
              href="https://gef.bedrock.engineer"
            >
              Bedrock.engineer GEF viewer
            </a>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-gray-700 mb-3">{t("contact")}</h3>
            <div>
              <p className="text-sm mb-1">
                {t("needSimilarApp")} {t("contactUs")}
                {"  "}
                <a
                  href="mailto:info@bedrock.engineer"
                  className="text-blue-400 hover:underline font-medium ml-1"
                >
                  info@bedrock.engineer
                </a>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-sm mb-1 inline-flex">
                {t("feedbackOrRequests")}
              </p>

              <Link
                to="/feedback"
                className="flex gap-1 items-center text-blue-400 hover:underline font-medium"
              >
                <MessageSquareIcon size={14} /> {t("giveFeedback")}
              </Link>

              <a
                className="flex gap-1 items-center text-blue-400 hover:underline font-medium"
                href="https://github.com/bedrock-engineer/bro-xml-app/issues"
              >
                <GithubIcon /> Github Issues
              </a>

              <a
                href="mailto:jules.blom@bedrock.engineer"
                className="flex gap-1 items-center text-blue-400 hover:underline font-medium"
              >
                <MailIcon size={12} /> jules.blom@bedrock.engineer
              </a>

              <a
                href="https://www.linkedin.com/company/bedrock-engineer/"
                className="flex gap-1 items-center text-blue-400 hover:underline font-medium"
              >
                <LinkedinIcon /> LinkedIn
              </a>
            </div>

            <div className="pt-2">
              <Link
                to="/info"
                className="flex gap-1 items-center text-blue-400 hover:underline font-medium"
              >
                <InfoIcon size={14} /> {t("info")}
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-gray-300">
          <p className="text-gray-400 text-xs text-center">{t("disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
}
