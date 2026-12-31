import dayjs from "dayjs";
import { useSyncExternalStore } from "react";
import {
  type Language,
  language,
  phoneLanguage,
  setLanguage,
  toLanguage,
} from "./i18n";
import { readFile, writeFile } from "./storage";
import { followMyTeams } from "./useMyTeam";

const FILE = "language.txt";

// empty: the one of the phone
let chosen = readFile(FILE) ?? "";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const apply = () => {
  setLanguage(chosen ? toLanguage(chosen) : phoneLanguage);
  // en-gb: 24 hours and the day before the month, like the other languages
  dayjs.locale(language == "en" ? "en-gb" : language);
};
apply();

const chooseLanguage = (value?: Language) => {
  chosen = value ?? "";
  writeFile(FILE, chosen);
  apply();
  listeners.forEach((listener) => listener());
  // the notifications too
  followMyTeams();
};

export const useLanguage = () => ({
  chosen: useSyncExternalStore(subscribe, () => chosen),
  chooseLanguage,
});
