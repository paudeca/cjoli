import cs from "./locales/cs.ts";
import de from "./locales/de.ts";
import en from "./locales/en.ts";
import es from "./locales/es.ts";
import fi from "./locales/fi.ts";
import fr from "./locales/fr.ts";
import nl from "./locales/nl.ts";
import pt from "./locales/pt.ts";

// same languages as the web
const TEXTS = { cs, de, en, es, fi, fr, nl, pt };
export type Language = keyof typeof TEXTS;
export type TextKey = keyof typeof fr;

export const toLanguage = (locale: string): Language => {
  const [code] = locale.split("-");
  return code in TEXTS ? (code as Language) : "en";
};

// EXPO_PUBLIC_LANGUAGE: to try another language than the one of the phone.
// shortcut: read once, a new language of the phone is used at the next start of the app
export const phoneLanguage = toLanguage(
  process.env.EXPO_PUBLIC_LANGUAGE ??
    Intl.DateTimeFormat().resolvedOptions().locale,
);

// the one chosen in the app, or the one of the phone
export let language = phoneLanguage;
export const setLanguage = (lang: Language) => {
  language = lang;
};

// each one in its own language
export const LANGUAGE_NAMES: Record<Language, string> = {
  cs: "🇨🇿 Čeština",
  de: "🇩🇪 Deutsch",
  en: "🇬🇧 English",
  es: "🇪🇸 Español",
  fi: "🇫🇮 Suomi",
  fr: "🇫🇷 Français",
  nl: "🇳🇱 Nederlands",
  pt: "🇵🇹 Português",
};

// Hermes has no Intl.PluralRules
const getForm = (lang: Language, count: number) => {
  if (lang == "fr" || lang == "pt") return count > 1 ? 1 : 0;
  if (count == 1) return 0;
  return lang == "cs" && (count == 0 || count > 4) ? 2 : 1;
};

export const translate = (
  lang: Language,
  key: TextKey,
  values: Record<string, string | number> = {},
) => {
  const forms = TEXTS[lang][key].split("|");
  const text = forms[getForm(lang, Number(values.count))] ?? forms[0];
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
};

export const t = (key: TextKey, values?: Record<string, string | number>) =>
  translate(language, key, values);

// "D MMMM", in the order and with the words of the language
export const getDayFormat = () => `${t("dayFormat")} ${t("monthFormat")}`;

export const formatDecimal = (value: string) =>
  language == "en" ? value : value.replace(".", ",");
