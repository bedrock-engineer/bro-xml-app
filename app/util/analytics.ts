import type { PostHog, PostHogConfig, Properties } from "posthog-js";
import { useSyncExternalStore } from "react";
import { siteIdForHost } from "~/site/site-config";
import { getCookieConsent } from "~/util/cookie-consent";

/**
 * PostHog, loaded off the critical path. posthog-js is ~300 KB, so it is not
 * part of the startup bundle: entry.client calls `startAnalytics` once the
 * browser is idle after hydration, and any call made before that (an early
 * click, a route load) loads it on demand. Calls queue on the load promise,
 * so nothing is dropped; until it has loaded, PostHog just isn't running.
 */

const token = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;

let loading: Promise<PostHog | null> | null = null;
let instance: PostHog | null = null;

/** Load and initialize PostHog once. Resolves to null on the server or without a token. */
export function startAnalytics(): Promise<PostHog | null> {
  loading ??= load();
  return loading;
}

async function load(): Promise<PostHog | null> {
  if (typeof document === "undefined" || !token || !host) {
    return null;
  }
  const { default: posthog } = await import("posthog-js");
  const config: Partial<PostHogConfig> = {
    api_host: host,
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
  };
  posthog.init(token, config);
  // Both front doors share one PostHog project; tag every event with the
  // site it came from.
  posthog.register({ site: siteIdForHost(globalThis.location.hostname) });
  instance = posthog;
  return posthog;
}

function withPostHog(callback: (posthog: PostHog) => void): void {
  startAnalytics()
    .then((posthog) => {
      if (posthog) {
        callback(posthog);
      }
    })
    .catch((error: unknown) => {
      console.error("Analytics failed to load:", error);
    });
}

/** The PostHog calls the app makes, safe to call before PostHog has loaded. */
export const analytics = {
  capture(event: string, properties?: Properties): void {
    withPostHog((posthog) => posthog.capture(event, properties));
  },
  setPersonProperties(properties: Properties): void {
    withPostHog((posthog) => {
      posthog.setPersonProperties(properties);
    });
  },
  /** Switch to device storage once the user accepts cookies. */
  persistOnDevice(): void {
    withPostHog((posthog) => {
      posthog.set_config({ persistence: "localStorage+cookie" });
    });
  },
};

/**
 * Whether a PostHog feature flag is on: undefined until PostHog has loaded
 * and fetched flags (and always on the server), then re-renders on changes.
 */
export function useFeatureFlagEnabled(flag: string): boolean | undefined {
  return useSyncExternalStore(
    subscribeToFlags,
    () => instance?.isFeatureEnabled(flag),
    noFlagsOnServer,
  );
}

function noFlagsOnServer(): boolean | undefined {
  return;
}

function subscribeToFlags(onChange: () => void): () => void {
  let unsubscribe: (() => void) | undefined;
  let active = true;
  withPostHog((posthog) => {
    if (active) {
      unsubscribe = posthog.onFeatureFlags(onChange);
    }
  });
  return () => {
    active = false;
    unsubscribe?.();
  };
}
