import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useFetcher } from "react-router";
import type { Locale } from "~/site/site-config";
import { useLocale, useSite } from "~/site/use-site";

interface SiteHeaderProps {
  /**
   * On the home page the app title is the page's h1. Other pages have their
   * own h1, so there the title is only a link home.
   */
  isHome?: boolean;
}

const languages: Array<{ locale: Locale; label: string }> = [
  { locale: "nl", label: "NL" },
  { locale: "en", label: "EN" },
];

/**
 * Logo, app title, page links and language switch, shared by every page.
 * Modelled on the bedrock.engineer navbar.
 */
export function SiteHeader({ isHome = false }: SiteHeaderProps) {
  const { t } = useTranslation();
  const site = useSite();
  const locale = useLocale();
  const fetcher = useFetcher();

  const title = (
    <Link
      to="/"
      className="group flex gap-2 items-center min-w-0 font-condensed text-xl leading-tight"
    >
      <img
        src="/bedrock.svg"
        width={24}
        height={24}
        alt=""
        className="shrink-0"
      />
      <span className="hidden sm:inline text-gray-12 transition-colors group-hover:text-green-11">
        Bedrock.engineer
      </span>
      <span aria-hidden="true" className="hidden sm:inline text-gray-7">
        /
      </span>
      <span className="truncate text-gray-11 transition-colors group-hover:text-green-11">
        {site.copy[locale].appTitle}
      </span>
    </Link>
  );

  return (
    <header className="sticky top-0 z-[100] mb-6 border-b border-gray-4 bg-gray-1">
      <div className="mx-auto flex max-w-[1800px] items-center gap-2 px-2 py-(--space-xs)">
        {isHome ? (
          <h1 className="min-w-0 me-auto">{title}</h1>
        ) : (
          <div className="min-w-0 me-auto">{title}</div>
        )}

        <nav
          aria-label={t("siteNavigation")}
          className="hidden md:flex items-center gap-2"
        >
          <NavLink to="/info" className="nav-link">
            {t("info")}
          </NavLink>
          <NavLink to="/feedback" className="nav-link">
            {t("feedback")}
          </NavLink>
        </nav>

        <div
          role="group"
          aria-label={t("language")}
          className="flex shrink-0 items-center gap-1 md:ms-4"
        >
          {languages.map((language) => (
            <Button
              key={language.locale}
              className="nav-link"
              aria-pressed={language.locale === locale}
              onPress={() => {
                if (language.locale === locale) {
                  return;
                }
                fetcher
                  .submit(
                    { locale: language.locale },
                    { method: "post", action: "/set-language" },
                  )
                  .catch((error: unknown) => {
                    console.error("Language change error:", error);
                  });
              }}
            >
              <span lang={language.locale}>{language.label}</span>
            </Button>
          ))}
        </div>
      </div>
    </header>
  );
}
