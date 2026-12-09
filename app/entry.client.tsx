import * as Sentry from "@sentry/react-router/cloudflare";
import i18next from "i18next";
import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { HydratedRouter } from "react-router/dom";
import { registerSW } from "virtual:pwa-register";
import resources from "~/locales";
import { startAnalytics } from "~/util/analytics";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  enabled: import.meta.env.PROD,
  integrations: [
    // No floating widget button; the form is opened from error boundaries.
    Sentry.feedbackIntegration({
      autoInject: false,
      colorScheme: "system",
    }),
  ],
});

const posthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
const posthogHost = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;

if ((!posthogToken || !posthogHost) && import.meta.env.DEV) {
  const missingVariable = posthogToken
    ? "VITE_PUBLIC_POSTHOG_HOST"
    : "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN";
  throw new Error(
    `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
  );
}

// Register service worker for offline support
registerSW({ immediate: true });

// A deploy renames the hashed chunks, so a tab opened before it fails to
// lazy-load the old ones ("Failed to fetch dynamically imported module").
// Reloading picks up the new HTML; the session flag stops a reload loop when
// the chunk is really gone.
const PRELOAD_RELOAD_KEY = "chunk-preload-reloaded";
globalThis.addEventListener("vite:preloadError", (event) => {
  if (sessionStorage.getItem(PRELOAD_RELOAD_KEY) === location.href) {
    return;
  }
  event.preventDefault();
  sessionStorage.setItem(PRELOAD_RELOAD_KEY, location.href);
  location.reload();
});

/**
 * Analytics is not on the critical path: start it once the page has hydrated
 * and the browser is idle. An earlier event (a click, a route load) starts
 * it sooner, on demand.
 */
function scheduleAnalytics() {
  if ("requestIdleCallback" in globalThis) {
    requestIdleCallback(() => void startAnalytics(), { timeout: 4000 });
  } else {
    setTimeout(() => void startAnalytics(), 1500);
  }
}

async function main() {
  await i18next.use(initReactI18next).init({
    resources,
    // The language the server rendered the page in
    lng: document.documentElement.lang === "en" ? "en" : "nl",
    supportedLngs: ["nl", "en"],
    fallbackLng: "nl",
    defaultNS: "translation",
    // React escapes rendered text already
    interpolation: { escapeValue: false },
  });

  startTransition(() => {
    hydrateRoot(
      document,
      <I18nextProvider i18n={i18next}>
        <StrictMode>
          <HydratedRouter onError={Sentry.sentryOnError} />
        </StrictMode>
      </I18nextProvider>,
    );
  });
  scheduleAnalytics();
}

// eslint-disable-next-line unicorn/prefer-top-level-await
main().catch(console.error);
