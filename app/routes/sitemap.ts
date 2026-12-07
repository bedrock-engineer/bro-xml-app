import { siteIdForHost, SITES } from "~/site/site-config";
import type { Route } from "./+types/sitemap";

const pages = [
  { path: "/", changefreq: "monthly", priority: "1.0" },
  { path: "/info", changefreq: "monthly", priority: "0.8" },
  { path: "/feedback", changefreq: "yearly", priority: "0.3" },
];

/** Both languages share one URL (the language is a cookie), hence no hreflang */
export function loader({ request }: Route.LoaderArgs) {
  const site = SITES[siteIdForHost(new URL(request.url).hostname)];
  const urls = pages
    .map(
      ({ path, changefreq, priority }) => `  <url>
    <loc>${site.origin}${path}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
    )
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
