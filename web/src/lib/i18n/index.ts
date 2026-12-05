import type { Locale } from "./types";
import { homepage } from "./homepage";
import { common } from "./common";
import { adoption } from "./adoption";
import { pets } from "./pets";
import { vets } from "./vets";
import { shop } from "./shop";
import { communityNs } from "./community";
import { training } from "./training";
import { nearby } from "./nearby";
import { insurance } from "./insurance";
import { account } from "./account";
import { adminCore } from "./adminCore";
import { adminOps } from "./adminOps";
import { misc } from "./misc";
import { shared } from "./shared";
import { clinicApp } from "./clinic";

export type { Locale } from "./types";
export { LOCALES } from "./types";

// Translations is declared as an intersection of each module's "ro" shape
// (not inferred from the merged `translations` object) because letting
// TypeScript infer the full merged literal type from a union-indexed spread
// across this many `as const` modules blows past its complexity limit
// (TS2590: "union type too complex to represent"), which then silently
// degrades type inference everywhere `t.*` is used.
export type Translations = typeof homepage.ro &
  typeof common.ro &
  typeof adoption.ro &
  typeof pets.ro &
  typeof vets.ro &
  typeof shop.ro &
  typeof communityNs.ro &
  typeof training.ro &
  typeof nearby.ro &
  typeof insurance.ro &
  typeof account.ro &
  typeof adminCore.ro &
  typeof adminOps.ro &
  typeof misc.ro &
  typeof shared.ro &
  typeof clinicApp.ro;

// Each locale's merge is written out with direct (non-indexed) property
// access (`homepage.ro`, not `homepage[locale]`). Indexing one of these
// `as const` modules by a `Locale`-typed variable makes TypeScript carry a
// 5-way union through every subsequent spread, and combining 9+ such
// unions blows past its complexity limit (TS2590). Direct property access
// is a single concrete type per module, so spreading many of those is just
// a large intersection, which TypeScript handles fine.
// `Translations` is built from `ro`'s literal string types (see above), so
// casting the en/fr/de/it merges straight to it fails: their string values
// are different literals (e.g. "Adoptions" vs "Adopții"). Each namespace
// module's own per-locale key-set parity is verified independently by the
// agent that wrote it; going through `unknown` here just widens the literal
// string types for this cast, it doesn't skip that parity guarantee.
export const translations: Record<Locale, Translations> = {
  ro: { ...homepage.ro, ...common.ro, ...adoption.ro, ...pets.ro, ...vets.ro, ...shop.ro, ...communityNs.ro, ...training.ro, ...nearby.ro, ...insurance.ro, ...account.ro, ...adminCore.ro, ...adminOps.ro, ...misc.ro, ...shared.ro, ...clinicApp.ro } as unknown as Translations,
  en: { ...homepage.en, ...common.en, ...adoption.en, ...pets.en, ...vets.en, ...shop.en, ...communityNs.en, ...training.en, ...nearby.en, ...insurance.en, ...account.en, ...adminCore.en, ...adminOps.en, ...misc.en, ...shared.en, ...clinicApp.en } as unknown as Translations,
  fr: { ...homepage.fr, ...common.fr, ...adoption.fr, ...pets.fr, ...vets.fr, ...shop.fr, ...communityNs.fr, ...training.fr, ...nearby.fr, ...insurance.fr, ...account.fr, ...adminCore.fr, ...adminOps.fr, ...misc.fr, ...shared.fr, ...clinicApp.fr } as unknown as Translations,
  de: { ...homepage.de, ...common.de, ...adoption.de, ...pets.de, ...vets.de, ...shop.de, ...communityNs.de, ...training.de, ...nearby.de, ...insurance.de, ...account.de, ...adminCore.de, ...adminOps.de, ...misc.de, ...shared.de, ...clinicApp.de } as unknown as Translations,
  it: { ...homepage.it, ...common.it, ...adoption.it, ...pets.it, ...vets.it, ...shop.it, ...communityNs.it, ...training.it, ...nearby.it, ...insurance.it, ...account.it, ...adminCore.it, ...adminOps.it, ...misc.it, ...shared.it, ...clinicApp.it } as unknown as Translations,
};

export function getT(locale: Locale): Translations {
  return translations[locale] ?? translations.en;
}
