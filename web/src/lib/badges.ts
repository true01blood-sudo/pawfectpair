export type BadgeKey =
  | "fondator"
  | "early_adopter"
  | "vechime_1y"
  | "vechime_2y"
  | "vechime_3y"
  | "activ"
  | "super_activ"
  | "legenda"
  | "salvator";

export type BadgeGroup = "cohorta" | "vechime" | "activitate" | "comunitate";

export const BADGES: Record<BadgeKey, { label: string; emoji: string; description: string; group: BadgeGroup }> = {
  fondator: {
    label: "Fondator",
    emoji: "🚀",
    description: "Printre primii 100 de utilizatori înregistrați pe Pet Care Services.",
    group: "cohorta",
  },
  early_adopter: {
    label: "Early Adopter",
    emoji: "🌟",
    description: "Printre primii 1.000 de utilizatori înregistrați pe Pet Care Services.",
    group: "cohorta",
  },
  vechime_1y: {
    label: "1 an pe platformă",
    emoji: "🥈",
    description: "Cont activ de cel puțin 1 an.",
    group: "vechime",
  },
  vechime_2y: {
    label: "2 ani pe platformă",
    emoji: "🥇",
    description: "Cont activ de cel puțin 2 ani.",
    group: "vechime",
  },
  vechime_3y: {
    label: "Stâlp al comunității",
    emoji: "💎",
    description: "Cont activ de cel puțin 3 ani.",
    group: "vechime",
  },
  activ: {
    label: "Activ",
    emoji: "🟢",
    description: "Implicare constantă în comunitate.",
    group: "activitate",
  },
  super_activ: {
    label: "Super Activ",
    emoji: "🔥",
    description: "Printre cei mai implicați utilizatori ai comunității.",
    group: "activitate",
  },
  legenda: {
    label: "Legendă",
    emoji: "🏆",
    description: "Nivel maxim de implicare în comunitate.",
    group: "activitate",
  },
  salvator: {
    label: "Salvator",
    emoji: "🦸",
    description: "A raportat cazuri PetResQ și a ajutat animale pierdute sau găsite.",
    group: "comunitate",
  },
};

// Ordinea contează la afișare compactă (un singur badge "reprezentativ")
// — cele mai greu de obținut / mai exclusive primele.
export const BADGE_PRIORITY: BadgeKey[] = [
  "fondator",
  "early_adopter",
  "legenda",
  "super_activ",
  "activ",
  "vechime_3y",
  "vechime_2y",
  "vechime_1y",
  "salvator",
];

export function isBadgeKey(key: string): key is BadgeKey {
  return key in BADGES;
}

/** Badge-ul "cel mai bun" dintr-un set de chei câștigate — pentru afișare compactă (ex: lângă nume). */
export function getTopBadge(keys: string[]): (typeof BADGES)[BadgeKey] | null {
  for (const key of BADGE_PRIORITY) {
    if (keys.includes(key)) return BADGES[key];
  }
  return null;
}
