import type { LanguageCode } from "../types";
import { en, type TranslationSchema } from "./en";
import { hi } from "./hi";
import { pa } from "./pa";

export const TRANSLATIONS: Record<LanguageCode, TranslationSchema> = {
  pa,
  hi,
  en,
};

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  pa: "ਪੰਜਾਬੀ",
  hi: "हिन्दी",
  en: "English",
};

export function pickLocalized<T extends Record<string, any>>(
  obj: T | null | undefined,
  fieldPrefix: string,
  language: LanguageCode
): string {
  if (!obj) return "";
  return obj[`${fieldPrefix}_${language}`] || obj[`${fieldPrefix}_en`] || "";
}
