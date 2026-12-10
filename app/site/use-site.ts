import { useTranslation } from "react-i18next";
import { useRouteLoaderData } from "react-router";
import type { loader as rootLoader } from "~/root";
import { type Locale, type SiteConfig, SITES } from "./site-config";

/** The site this page is served as, from the root loader */
export function useSite(): SiteConfig {
  const data = useRouteLoaderData<typeof rootLoader>("root");
  return SITES[data?.siteId ?? "bro"];
}

/** The current UI language, narrowed to a supported locale */
export function useLocale(): Locale {
  const { i18n } = useTranslation();
  return i18n.language === "en" ? "en" : "nl";
}
