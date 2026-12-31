import { useTranslation } from "react-i18next";
import { TeamResult } from "./compare";

// the score of a finished match seen by a team
export const useScoreLabel = () => {
  const { t } = useTranslation();
  return ({ match, score }: Pick<TeamResult, "match" | "score">) => {
    if (match.forfeitA || match.forfeitB) {
      return t("match.forfeit", "Forfeit");
    }
    const isShootout =
      match.scoreA == match.scoreB && (match.winnerA || match.winnerB);
    return isShootout ? `${score} ${t("compare.shootout", "SO")}` : score;
  };
};
