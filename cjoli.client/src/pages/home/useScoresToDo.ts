import dayjs from "dayjs";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { Match, Tourney } from "../../models";

// in minutes, when the tourney does not give it
const DEFAULT_DURATION = 60;

// the result should be known: finished since "delay" minutes, but not a
// result forgotten in an old tourney
export const isExpected = (
  time: Match["time"],
  tourney?: Tourney,
  delay = 0,
) => {
  const end = dayjs(time).add(
    (tourney?.matchDuration || DEFAULT_DURATION) + delay,
    "minute",
  );
  return end.isBefore(dayjs()) && end.isAfter(dayjs().subtract(7, "day"));
};

// in minutes: Tournify gives the score a little after the match
const TOURNIFY_DELAY = 20;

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

  // Tournify gives the scores: only those it forgets
  if (tourney?.tournify) {
    const isMissing = (match: Match) =>
      canScore &&
      !match.done &&
      !!match.teamIdA &&
      !!match.teamIdB &&
      isExpected(match.time, tourney, TOURNIFY_DELAY);
    return { toDo: matches.filter(isMissing), sent: [] };
  }
  return { toDo: matches.filter(isToDo), sent: matches.filter(isSent) };
};

// the friendly matches without score and the contests without podium
export const useEventsToDo = () => {
  const { phases, tourney } = useCJoli();
  return (phases ?? [])
    .flatMap((phase) => phase.events ?? [])
    .filter(
      ({ eventType, datas, time }) =>
        (eventType == "Friendly" || eventType == "Competition") &&
        !(datas && JSON.parse(datas).done) &&
        isExpected(time, tourney),
    );
};
