import { Match } from "../../../models";
import { ReactNode } from "react";
import { useMatchRow } from "./useMatchRow";
import { Trans, useTranslation } from "react-i18next";
import TeamName from "../../../components/TeamName";
import ScoreMatchView from "./ScoreMatchView";
import BetScoreBadge from "../../../components/BetScoreBadge";
import CJoliPopover from "../../../components/CJoliPopover";

const Line = ({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) => (
  <div className="border-b border-separator py-2">
    <div className="font-bold">{label}</div>
    {children}
  </div>
);

const BetScore = ({ match }: { match: Match }) => {
  const { isSimulation } = useMatchRow();
  const { t } = useTranslation();
  const { userMatch } = match;
  if (!isSimulation || !userMatch || !match.done) {
    return null;
  }

  return (
    <CJoliPopover
      label={t("betScore.point", "Points")}
      trigger={<BetScoreBadge score={userMatch.betScore || 0} />}
      title={
        <>
          <TeamName positionId={match.positionIdA} hideFavorite /> -{" "}
          <TeamName positionId={match.positionIdB} hideFavorite />
        </>
      }
    >
      <Line label={<Trans i18nKey="betScore.finalScore">Final score</Trans>}>
        <ScoreMatchView match={match} />
      </Line>
      <Line
        label={<Trans i18nKey="betScore.forecastScore">Forecast Score</Trans>}
      >
        <ScoreMatchView match={userMatch} />
      </Line>
      <Line label={<Trans i18nKey="betScore.point">Points</Trans>}>
        <BetScoreBadge score={userMatch.betScore} />
      </Line>
    </CJoliPopover>
  );
};

export default BetScore;
