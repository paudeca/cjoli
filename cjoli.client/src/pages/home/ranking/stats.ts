import { useTranslation } from "react-i18next";
import { Score, Tourney } from "../../../models";

interface Stat {
  key: keyof Score;
  label: string;
  info: string;
  hideXl?: boolean;
}

export const useStats = (tourney?: Tourney) => {
  const { t } = useTranslation();
  const stats: Stat[] = [
    { key: "game", label: "PJ", info: t("rank.game", "Games played") },
    { key: "win", label: "V", info: t("rank.win", "Victories") },
    { key: "neutral", label: "N", info: t("rank.neutral", "Drawn games") },
    { key: "loss", label: "D", info: t("rank.loss", "Defeats") },
    { key: "goalFor", label: "BP", info: t("rank.goalFor", "Goals for") },
    {
      key: "goalAgainst",
      label: "BC",
      info: t("rank.goalAgainst", "Goals against"),
    },
    {
      key: "shutOut",
      label: "BL",
      info: t("rank.shutOut", "ShutOut"),
      hideXl: true,
    },
  ];
  if (tourney?.config?.hasPenalty) {
    stats.push({
      key: "penalty",
      label: "P",
      info: t("rank.penalty", "Penalty"),
      hideXl: true,
    });
  }
  stats.push({
    key: "goalDiff",
    label: "+/-",
    info: t("rank.goalDiff", "Goal average"),
    hideXl: true,
  });
  return stats;
};

// stats kept in the row on mobile, the others are in the details
export const MOBILE_STATS: (keyof Score)[] = ["game", "goalDiff"];
