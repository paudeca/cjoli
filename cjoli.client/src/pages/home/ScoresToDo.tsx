import dayjs from "dayjs";
import { Trans } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import ScoreProposal from "../match/ScoreProposal";

// in minutes, when the tourney does not give it
const DEFAULT_DURATION = 60;

// the matches waiting for a score of the visitor
const ScoresToDo = () => {
  const { matches, tourney } = useCJoli();
  const { canScore, getLinkTeamId } = useUser();

  // eslint-disable-next-line complexity
  const isToDo = (match: Match) => {
    if (match.done) return false;
    const entries = match.scoreEntries ?? [];
    if (entries.length == 2) return canScore || !!getLinkTeamId(match);
    if (canScore) {
      const end = dayjs(match.time).add(
        tourney?.matchDuration || DEFAULT_DURATION,
        "minute",
      );
      // the others will be validated without anybody
      return (
        !match.scoreValidationTime &&
        (entries.length > 0 || end.isBefore(dayjs()))
      );
    }
    const teamId = getLinkTeamId(match);
    const ownSource = teamId == match.teamIdA ? "TeamA" : "TeamB";
    return (
      !!teamId &&
      dayjs(match.time).isBefore(dayjs()) &&
      !entries.some((e) => e.source == ownSource)
    );
  };

  // Tournify gives the scores
  const toDo = tourney?.tournify ? [] : matches.filter(isToDo);
  if (toDo.length == 0) {
    return null;
  }
  return (
    <CJoliSection data-testid="scoresToDo">
      <CJoliCard className="flex flex-col gap-3 p-3 md:p-4">
        <CJoliTitle>
          <Trans i18nKey="proposal.toDo">Scores to fill in</Trans> (
          {toDo.length})
        </CJoliTitle>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {toDo.map((match) => (
            <div key={match.id} className="flex flex-col gap-1">
              <span className="text-sm text-gray-600">
                {dayjs(match.time).format("dddd LT")}
                {match.location && ` · ${match.location}`}
              </span>
              <TeamName positionId={match.positionIdA} hideFavorite />
              <TeamName positionId={match.positionIdB} hideFavorite />
              <ScoreProposal match={match} isAlwaysShown />
            </div>
          ))}
        </div>
      </CJoliCard>
    </CJoliSection>
  );
};

export default ScoresToDo;
