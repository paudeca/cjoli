import dayjs from "dayjs";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";

// in minutes, when the tourney does not give it
const DEFAULT_DURATION = 60;

// the matches waiting for a score of the visitor, and the scores already sent
export const useScoresToDo = () => {
  const { matches, tourney } = useCJoli();
  const { canScore, getLinkTeamId } = useUser();

  const isSent = (match: Match) => {
    const teamId = canScore ? undefined : getLinkTeamId(match);
    const ownSource = teamId == match.teamIdA ? "TeamA" : "TeamB";
    const entries = match.scoreEntries ?? [];
    return (
      !match.done &&
      !!teamId &&
      entries.length == 1 &&
      entries[0].source == ownSource
    );
  };

  // eslint-disable-next-line complexity
  const isToDo = (match: Match) => {
    if (match.done || isSent(match)) return false;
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
    return !!getLinkTeamId(match) && dayjs(match.time).isBefore(dayjs());
  };

  // Tournify gives the scores
  const list = tourney?.tournify ? [] : matches;
  return { toDo: list.filter(isToDo), sent: list.filter(isSent) };
};
