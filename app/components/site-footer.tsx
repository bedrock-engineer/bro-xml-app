import { InfoIcon, MailIcon, MessageSquareIcon } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { otherSite } from "~/site/site-config";
import { useLocale, useSite } from "~/site/use-site";
import { GithubIcon, LinkedinIcon } from "./brand-icons";
import { InstallInstructions } from "./install-instructions";

/** About, contact and disclaimer footer shared by every page. */
export function SiteFooter() {
  const { t } = useTranslation();
  const site = useSite();
  const other = otherSite(site);
  const locale = useLocale();

  return (
    <footer className="mt-8 py-8 border-t border-gray-300 text-sm text-gray-500">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <div className="space-y-3">
            <h2 className="font-semibold text-gray-700 mb-3">{t("about")}</h2>

            <p className="text-sm">{site.copy[locale].description}</p>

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
              className="hover:underline flex gap-1 items-center mt-2 font-condensed text-wordmark"
              href="https://bedrock.engineer"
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
              className="link flex gap-1 items-center text-sm mt-2"
              href={other.origin}
            >
              {other.copy[locale].siteName}
            </a>
          </div>

          <div className="space-y-4">
            <h2 className="font-semibold text-gray-700 mb-3">{t("contact")}</h2>
            <div>
              <p className="text-sm mb-1">
                {t("needSimilarApp")} {t("contactUs")}
                {"  "}
                <a
                  href="mailto:info@bedrock.engineer"
                  className="link font-medium ml-1"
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
                className="link flex gap-1 items-center font-medium"
              >
                <MessageSquareIcon size={14} /> {t("giveFeedback")}
              </Link>

              <a
                className="link flex gap-1 items-center font-medium"
                href="https://github.com/bedrock-engineer/bro-xml-app/issues"
              >
                <GithubIcon /> Github Issues
              </a>

              <a
                href="mailto:jules.blom@bedrock.engineer"
                className="link flex gap-1 items-center font-medium"
              >
                <MailIcon size={12} /> jules.blom@bedrock.engineer
              </a>

              <a
                href="https://www.linkedin.com/company/bedrock-engineer/"
                className="link flex gap-1 items-center font-medium"
              >
                <LinkedinIcon /> LinkedIn
              </a>
            </div>

            <div className="pt-2">
              <Link
                to="/info"
                className="link flex gap-1 items-center font-medium"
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
