import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { Match, MatchEventType } from "../../models";

// what is lost with the sheet of a match, before the admin confirms
export const useSheetLoss = (match: Match) => {
  const { t } = useTranslation();
  const { tourney } = useCJoli();
  const count = (type: MatchEventType) =>
    match.matchEvents?.filter((e) => e.type == type).length ?? 0;
  const [goals, penalties, notes] = [
    count("Goal"),
    count("Penalty"),
    count("Note"),
  ];
  const list = [
    match.done &&
      t("match.lostScore", "score {{score}}", {
        score: `${match.scoreA} - ${match.scoreB}`,
      }),
    goals > 0 && t("match.lostGoals", "{{count}} goals", { count: goals }),
    penalties > 0 &&
      t("match.lostPenalties", "{{count}} penalties", { count: penalties }),
    notes > 0 && t("match.lostNotes", "{{count}} notes", { count: notes }),
  ].filter(Boolean);
  return [
    list.length > 0 &&
      t("match.willLose", "You will lose: {{list}}. This cannot be undone.", {
        list: list.join(", "),
      }),
    !match.done &&
      t("match.upcomingAgain", "The match will be upcoming again."),
    // the next update from Tournify gives the score again
    match.done &&
      !!tourney?.tournify &&
      t(
        "match.tournifyScoreBack",
        "If the score comes from Tournify, it will come back by itself, but not the sheet.",
      ),
  ]
    .filter(Boolean)
    .join(" ");
};
