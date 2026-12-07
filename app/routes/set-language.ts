import { redirect } from "react-router";
import { localeCookie, supportedLanguages } from "~/middleware/i18next";
import { posthogContext } from "~/middleware/posthog";
import { readFormData } from "~/util/form-data";
import type { Route } from "./+types/set-language";

export async function action({ request, context }: Route.ActionArgs) {
  const formData = await readFormData(request);
  const locale = formData.get("locale");

  if (typeof locale !== "string" || !supportedLanguages.includes(locale)) {
    throw new TypeError("Invalid locale");
  }

  context.get(posthogContext)?.capture({
    event: "language_changed",
    properties: { locale },
  });

  return redirect(sameOriginPath(request), {
    headers: {
      "Set-Cookie": await localeCookie.serialize(locale),
    },
  });
}

/**
 * Back to the page the switch was made on (e.g. /CPT000000000029 or /info),
 * judged by the Referer; "/" when it is missing or from another origin.
 */
function sameOriginPath(request: Request): string {
  const referer = request.headers.get("Referer");
  if (!referer) {
    return "/";
  }
  try {
    const url = new URL(referer);
    return url.origin === new URL(request.url).origin
      ? `${url.pathname}${url.search}`
      : "/";
  } catch {
    return "/";
  }
}
