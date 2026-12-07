import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { Link, useFetcher } from "react-router";

interface SiteHeaderProps {
  /**
   * On the home page the app title is the page's h1. Other pages have their
   * own h1, so there the title is only a link home.
   */
  isHome?: boolean;
}

/** Logo, app title and language switch, shared by every page. */
export function SiteHeader({ isHome = false }: SiteHeaderProps) {
  const { t, i18n } = useTranslation();
  const fetcher = useFetcher();
  const otherLanguage = i18n.language === "nl" ? "en" : "nl";

  const title = (
    <Link
      to="/"
      className="flex gap-2 items-center min-w-0 hover:opacity-80"
      style={{ fontFamily: "var(--font-condensed)" }}
    >
      <img src="/bedrock.svg" width={30} alt="" className="shrink-0" />
      <span className="hidden sm:inline" style={{ color: "hsl(110 3% 53%)" }}>
        Bedrock.engineer
      </span>{" "}
      {t("appTitle")}
    </Link>
  );

  return (
    <header className="mb-6 border-b border-gray-300 py-4 px-2">
      <div
        style={{ maxWidth: "clamp(360px, 100%, 1800px)" }}
        className="mx-auto flex justify-between items-center gap-2"
      >
        {isHome ? (
          <h1 className="text-xl sm:text-3xl min-w-0">{title}</h1>
        ) : (
          <div className="text-xl sm:text-3xl min-w-0">{title}</div>
        )}

        <Button
          className="shrink-0 px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 transition-colors"
          onPress={() => {
            fetcher
              .submit(
                { locale: otherLanguage },
                { method: "post", action: "/set-language" },
              )
              .catch((error: unknown) => {
                console.error("Language change error:", error);
              });
          }}
        >
          {otherLanguage === "en" ? "English" : "Nederlands"}
        </Button>
      </div>
    </header>
  );
}
