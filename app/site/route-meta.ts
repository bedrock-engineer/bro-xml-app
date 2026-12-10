import { type Locale, type SiteConfig, SITES } from "./site-config";

interface RootMatch {
  loaderData?: unknown;
}

/**
 * Site and locale for a route's `meta` function, from the root loader (the
 * first match). Falls back to the BRO site in Dutch when the root loader
 * has no data, as in an error response.
 */
export function siteAndLocale(matches: ReadonlyArray<RootMatch | undefined>): {
  site: SiteConfig;
  locale: Locale;
} {
  const data = matches[0]?.loaderData as
    { siteId?: keyof typeof SITES; locale?: string } | undefined;
  return {
    site: SITES[data?.siteId ?? "bro"],
    locale: data?.locale === "en" ? "en" : "nl",
  };
}
