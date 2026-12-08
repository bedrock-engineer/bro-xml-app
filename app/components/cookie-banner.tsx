import { usePostHog } from "@posthog/react";
import { useState, useSyncExternalStore } from "react";
import { Button, Dialog } from "react-aria-components";
import { useTranslation } from "react-i18next";

const COOKIE_CONSENT_KEY = "cookie_consent";

type CookieConsent = "accepted" | "declined";

export function getCookieConsent(): CookieConsent | undefined {
  let value: string | null;
  try {
    value = localStorage.getItem(COOKIE_CONSENT_KEY);
  } catch {
    // Storage blocked (site data disabled): treat as undecided, which keeps
    // PostHog cookieless. This runs at app start, so it must not throw.
    return;
  }
  if (value === "accepted" || value === "declined") {
    return value;
  }
  return;
}

const noop = () => {
  // useSyncExternalStore requires an unsubscribe callback; nothing to clean up.
};
const subscribeToNothing = () => noop;

/**
 * Non-modal consent dialog: it must not trap focus or block the page,
 * so it renders a bare Dialog in a corner instead of Modal/ModalOverlay.
 * PostHog runs cookieless (memory persistence) until "accepted" flips it
 * to device storage; "declined" keeps it cookieless. See entry.client.tsx
 * for the matching init.
 */
export function CookieBanner() {
  const { t } = useTranslation();
  const posthog = usePostHog();
  // Consent lives in localStorage, so SSR and hydration must render nothing.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  const [decided, setDecided] = useState(false);

  const visible = hydrated && !decided && getCookieConsent() === undefined;
  if (!visible) {
    return null;
  }

  function decide(consent: CookieConsent) {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, consent);
    } catch {
      // Storage blocked: the choice holds for this page view only
    }
    if (consent === "accepted") {
      posthog.set_config({ persistence: "localStorage+cookie" });
    }
    setDecided(true);
  }

  return (
    <Dialog
      aria-label={t("cookieBannerLabel")}
      className="fixed inset-be-4 inset-s-4 z-50 max-w-xs bg-gray-1 border border-gray-4 rounded-sm shadow-(--shadow-md) p-4 outline-hidden"
    >
      <p className="text-sm text-gray-12 mbe-3">{t("cookieBannerText")}</p>
      <div className="flex gap-2">
        <Button
          className="cta-button flex-1 px-3 py-2 text-sm"
          onPress={() => {
            decide("accepted");
          }}
        >
          {t("cookieBannerAccept")}
        </Button>
        <Button
          className="cta-button-secondary flex-1 px-3 py-2 text-sm"
          onPress={() => {
            decide("declined");
          }}
        >
          {t("cookieBannerDecline")}
        </Button>
      </div>
    </Dialog>
  );
}
