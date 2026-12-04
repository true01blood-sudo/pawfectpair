import type { Locale } from "./types";
import { homepage } from "./homepage";
import { common } from "./common";
import { adoption } from "./adoption";
import { pets } from "./pets";
import { vets } from "./vets";
import { shop } from "./shop";

export type { Locale } from "./types";
export { LOCALES } from "./types";

function mergeLocale(locale: Locale) {
  return {
    ...homepage[locale],
    ...common[locale],
    ...adoption[locale],
    ...pets[locale],
    ...vets[locale],
    ...shop[locale],
  };
}

export const translations = {
  ro: mergeLocale("ro"),
  en: mergeLocale("en"),
  fr: mergeLocale("fr"),
  de: mergeLocale("de"),
  it: mergeLocale("it"),
} as const;

export type Translations = (typeof translations)["ro"];

export function getT(locale: Locale): Translations {
  return (translations[locale] ?? translations.en) as Translations;
}
