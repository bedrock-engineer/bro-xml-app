import * as Sentry from "@sentry/react-router/cloudflare";
import { PostHogProvider } from "@posthog/react";
import i18next from "i18next";
import posthog from "posthog-js";
import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { HydratedRouter } from "react-router/dom";
import { registerSW } from "virtual:pwa-register";
import { documentLocale, loadTranslations } from "~/locales/load";
import { getCookieConsent } from "~/components/cookie-banner";
import { siteIdForHost } from "~/site/site-config";

// Start fetching the page's language before the analytics setup below, so
// the request overlaps with it instead of delaying hydration afterwards.
const lng = documentLocale();
const translations = loadTranslations(lng);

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

if (posthogToken && posthogHost) {
  posthog.init(posthogToken, {
    api_host: posthogHost,
    defaults: "2026-01-30",
    capture_exceptions: true,
    tracing_headers: [globalThis.location.hostname],
    // Cookieless until the CookieBanner records "accepted"; memory persistence
    // stores nothing on the device, so no consent is required for it.
    persistence:
      getCookieConsent() === "accepted" ? "localStorage+cookie" : "memory",
    // The remote-config-loaded Conversations widget writes ph_conv_* to
    // localStorage even with memory persistence, which would break the
    // banner's "nothing stored when declined" promise.
    disable_conversations: true,
  });
  // Both front doors share one PostHog project; tag every event with the
  // site it came from.
  posthog.register({ site: siteIdForHost(globalThis.location.hostname) });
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

async function main() {
  // Only the page's language (the <html lang> the server rendered). The
  // other one is fetched if the user switches (root.tsx, switchLanguage).
  await i18next.use(initReactI18next).init({
    lng,
    resources: { [lng]: { translation: await translations } },
    supportedLngs: ["nl", "en"],
    // Both languages define every key (typed), so there is nothing to fall
    // back to, and no fallback bundle to download.
    fallbackLng: false,
    defaultNS: "translation",
    // React escapes rendered text already
    interpolation: { escapeValue: false },
  });

  startTransition(() => {
    hydrateRoot(
      document,
      <PostHogProvider client={posthog}>
        <I18nextProvider i18n={i18next}>
          <StrictMode>
            <HydratedRouter onError={Sentry.sentryOnError} />
          </StrictMode>
        </I18nextProvider>
      </PostHogProvider>,
    );
  });
}

// eslint-disable-next-line unicorn/prefer-top-level-await
main().catch(console.error);
