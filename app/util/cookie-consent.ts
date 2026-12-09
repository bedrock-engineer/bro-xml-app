export const COOKIE_CONSENT_KEY = "cookie_consent";

export type CookieConsent = "accepted" | "declined";

export function getCookieConsent(): CookieConsent | undefined {
  let value: string | null;
  try {
    value = localStorage.getItem(COOKIE_CONSENT_KEY);
  } catch {
    // Storage blocked (site data disabled): treat as undecided, which keeps
    // PostHog cookieless. Read when analytics starts, so it must not throw.
    return;
  }
  if (value === "accepted" || value === "declined") {
    return value;
  }
  return;
}
