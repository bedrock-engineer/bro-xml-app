import { initReactI18next } from "react-i18next";
import { createCookie } from "react-router";
import { createI18nextMiddleware } from "remix-i18next";
import resources from "~/locales";

export const supportedLanguages: ReadonlyArray<string> = ["nl", "en"];

// This cookie will be used to store the user locale preference
export const localeCookie = createCookie("lng", {
  path: "/",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  httpOnly: true,
});

export const [i18nextMiddleware, getLocale] = createI18nextMiddleware({
  detection: {
    supportedLanguages: [...supportedLanguages],
    fallbackLanguage: "nl",
    cookie: localeCookie,
    // Cookie first (user's explicit choice), then Accept-Language header
    order: ["cookie", "header"],
  },
  // React escapes rendered text already
  i18next: { resources, interpolation: { escapeValue: false } },
  plugins: [initReactI18next],
});

// This adds type-safety to the `t` function
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: typeof resources.en;
  }
}
