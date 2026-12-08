import type { i18n } from "i18next";
import type { Locale } from "~/site/site-config";

// One chunk per language, so the browser downloads only the one in use.
// Literal paths keep the imports statically analyzable for the bundler.
const loaders = {
  nl: () => import("./nl"),
  en: () => import("./en"),
} satisfies Record<Locale, () => Promise<unknown>>;

/** The <html lang> the server rendered, which is the page's language. */
export function documentLocale(): Locale {
  return document.documentElement.lang === "en" ? "en" : "nl";
}

export async function loadTranslations(locale: Locale) {
  const { default: bundle } = await loaders[locale]();
  return bundle.translation;
}

/**
 * Switch the client i18next instance to `locale`, fetching that language's
 * strings first if this page hasn't loaded them yet.
 */
export async function switchLanguage(
  instance: i18n,
  locale: Locale,
): Promise<void> {
  if (!instance.hasResourceBundle(locale, "translation")) {
    instance.addResourceBundle(
      locale,
      "translation",
      await loadTranslations(locale),
    );
  }
  await instance.changeLanguage(locale);
}
