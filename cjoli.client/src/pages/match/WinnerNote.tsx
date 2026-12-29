import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { Match } from "../../models";
import { getWinner } from "./matchSheet";

// when the score alone does not tell why a team wins
const WinnerNote = ({ match }: { match: Match }) => {
  const { getTeamInfo } = useCJoli();
  const { t } = useTranslation();
  const winner = getWinner(match);
  const isForfeit = match.forfeitA || match.forfeitB;
  if (
    !match.done ||
    !winner ||
    (!isForfeit && match.scoreA != match.scoreB)
  ) {
    return null;
  }
  const getName = (team: "A" | "B") =>
    getTeamInfo(
      team == "A" ? match.positionIdA : match.positionIdB,
      undefined,
      false,
    ).name;
  return (
    <p className="text-center font-semibold" data-testid="winnerNote">
      {isForfeit
        ? `${t("match.forfeit", "Forfeit")} : ${getName(winner == "A" ? "B" : "A")}`
        : `${t("match.shootout", "Victory after the penalty shootout")} : ${getName(winner)}`}
    </p>
  );
};

export default WinnerNote;
