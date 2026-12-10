/**
 * Short cache with stale-while-revalidate
 * Cloudflare will cache for 1 hour, browsers for 5 minutes
 * Stale content can be served for 1 day while revalidating
 *
 * The page is rendered in the language from the lng cookie or
 * Accept-Language, so a cached copy only fits requests with the same ones.
 * Without Vary, the data request after a language switch is served from the
 * browser cache and the switch only works once.
 */
export function documentHeaders() {
  return {
    "Cache-Control":
      "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    Vary: "Cookie, Accept-Language",
  };
}
