import { useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import { Score } from "../../../models";
import { useScoreLabel } from "../../team/useScoreLabel";
import { getTies, ScoreTable } from "./points";
import { useStats } from "./stats";

const COLORS: Record<string, string> = {
  ahead: "text-win",
  behind: "text-loss",
  equal: "text-gray-600",
};

// under a team, when its points are not enough to rank it
const ScoreTies = (props: ScoreTable) => {
  const { t } = useTranslation();
  const { getTeamInfo } = useCJoli();
  const getLabel = useScoreLabel();
  const stats = useStats(props.tourney);
  const score = props.scores[props.index];

  const getReason = ({
    type,
    other,
    matches,
  }: ReturnType<typeof getTies>[number]) => {
    if (type == "direct") {
      const labels = matches.map((match) => {
        const { scoreA: a, scoreB: b } = match;
        const isA = match.positionIdA == score.positionId;
        return getLabel({ match, score: isA ? `${a} – ${b}` : `${b} – ${a}` });
      });
      return `${t("ranking.directMatch", "Direct match")} ${labels.join(", ")}`;
    }
    if (type == "youngest") return t("ranking.youngestTeam", "Youngest team");
    const stat = stats.find(({ key }) => key == type);
    if (!stat) return "";
    const [a, b] = [score, other].map((s: Score) => Number(s[stat.key]));
    return `${stat.info} ${t("ranking.against", { a, b })}`;
  };

  const names: Record<string, string> = {
    ahead: "ranking.aheadOf",
    behind: "ranking.behindOf",
    equal: "ranking.tiedWith",
  };
  return (
    <>
      {getTies(props).map((tie) => (
        <div
          key={tie.other.positionId}
          data-testid={`tie-${score.positionId}`}
          className={`py-0.5 text-left text-xs ${COLORS[tie.place]}`}
        >
          {[
            t(names[tie.place], {
              team: getTeamInfo(tie.other.positionId).name,
            }),
            getReason(tie),
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      ))}
    </>
  );
};

export default ScoreTies;
