import { siteIdForHost, SITES } from "~/site/site-config";
import type { Route } from "./+types/robots";

export function loader({ request }: Route.LoaderArgs) {
  const site = SITES[siteIdForHost(new URL(request.url).hostname)];
  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
