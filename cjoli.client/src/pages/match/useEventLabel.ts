import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { Match, MatchEvent, MatchEventType } from "../../models";

export const EVENT_ICONS: Record<MatchEventType, string> = {
  Start: "▶️",
  Goal: "🏒",
  Penalty: "🟥",
  Note: "📝",
};

export const useEventLabel = (match: Match) => {
  const { getTeamInfo } = useCJoli();
  const { t } = useTranslation();
  const types: Record<MatchEventType, string> = {
    Start: t("matchSheet.start", "Start of the match"),
    Goal: t("matchSheet.goal", "Goal"),
    Penalty: t("matchSheet.penalty", "Penalty"),
    Note: t("matchSheet.note", "Note"),
  };
  return ({ type, team }: Pick<MatchEvent, "type" | "team">) =>
    team
      ? `${types[type]} - ${getTeamInfo(team == "A" ? match.positionIdA : match.positionIdB).name}`
      : types[type];
};
