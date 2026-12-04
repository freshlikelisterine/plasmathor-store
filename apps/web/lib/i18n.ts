// Languages the store serves.
export const locales = ["ro", "en", "it"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// Names shown in the language switch, in this order.
export const languages = [
  { code: "ro", name: "Română" },
  { code: "en", name: "English" },
  { code: "it", name: "Italiano" },
] as const;
