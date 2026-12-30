import { useTranslation } from "react-i18next";
import { MATCH_TYPES } from "../../models/Match";

const RULES = [
  "simple",
  "simple210",
  "simple310",
  "simple320",
  "simple321",
  "simple310Goal",
  "simple310Average",
  "tournify",
  "cholet",
  "henderson",
  "hogly",
  "lyon",
  "nordcup",
  "scooby",
];
const EVENT_TYPES = ["Info", "Resurfacing", "Lunch", "Friendly", "Competition"];

// the choices of the settings, with their names
export const useOptions = () => {
  const { t } = useTranslation();
  const getOptions = (key: string, values: string[]) =>
    values.map((value) => ({
      value,
      label: t(`setting.${key}.${value}`, value),
    }));
  return {
    matchTypes: getOptions("matchType", MATCH_TYPES),
    eventTypes: getOptions("eventType", EVENT_TYPES),
    // a name unknown by the server uses the simple rule
    getRules: (current?: string) => [
      ...getOptions("rule", RULES),
      ...(current && !RULES.includes(current)
        ? [
            {
              value: current,
              label: t("setting.unknownRule", {
                rule: current,
                defaultValue: "{{rule}} (unknown: the simple rule is used)",
              }),
            },
          ]
        : []),
    ],
  };
};
