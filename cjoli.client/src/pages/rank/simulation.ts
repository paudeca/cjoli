import { Match, Ranking, Score, Squad } from "../../models";

const isEstimated = (match: Match) => !match.done && !!match.estimate;

// a match to play, with the score of the robot or of the visitor as its result
export const toSimulated = (match: Match): Match =>
  isEstimated(match)
    ? { ...match, ...(match.userMatch ?? match.estimate), done: true }
    : match;

// the tourney as if it was finished
export const toSimulatedRanking = (ranking: Ranking): Ranking => ({
  ...ranking,
  tourney: {
    ...ranking.tourney,
    phases: ranking.tourney.phases.map((phase) => ({
      ...phase,
      squads: phase.squads.map((squad) => ({
        ...squad,
        matches: squad.matches.map(toSimulated),
      })),
    })),
  },
});

const getSquads = ({ tourney }: Ranking) =>
  tourney.phases.flatMap((phase) =>
    [...phase.squads].sort((a, b) => a.order - b.order),
  );

// the simulation changes nothing in a finished tourney
export const hasEstimates = (ranking?: Ranking) =>
  !!ranking?.tourney &&
  getSquads(ranking).some((squad) => squad.matches.some(isEstimated));

export interface Step {
  squad: Squad;
  // in a group
  rank?: number;
  // in a bracket, or alone
  match?: Match;
}

// from the first group to the last match of a team
export const getTeamPath = (ranking: Ranking, teamId: number): Step[] =>
  getSquads(ranking).flatMap((squad): Step[] => {
    const isMine = (positionId: number) =>
      squad.positions.some((p) => p.id == positionId && p.teamId == teamId);
    if (squad.type == "Bracket" || squad.matches.length == 1) {
      return squad.matches
        .filter((m) => isMine(m.positionIdA) || isMine(m.positionIdB))
        .sort((a, b) => String(a.time).localeCompare(String(b.time)))
        .map((match) => ({ squad, match }));
    }
    const score = ranking.scores.scoreSquads
      .find((s) => s.squadId == squad.id)
      ?.scores.find((s) => isMine(s.positionId));
    return score ? [{ squad, rank: score.rank }] : [];
  });

// the places won or lost by each position since the scores before the tries
export const getMoves = (
  [ranking, scores]: [Ranking, Score[]],
  [baseRanking, baseScores]: [Ranking, Score[]],
) => {
  // the teams of a position can change
  const getRanks = (from: Ranking, list: Score[]) => {
    const teams = new Map(
      getSquads(from).flatMap((s) => s.positions.map((p) => [p.id, p.teamId])),
    );
    return list.map((s) => ({ ...s, teamId: teams.get(s.positionId) }));
  };
  const before = new Map(
    getRanks(baseRanking, baseScores).map((s) => [s.teamId, s.rank]),
  );
  return new Map(
    getRanks(ranking, scores).map((s) => [
      s.positionId,
      s.teamId ? (before.get(s.teamId) ?? s.rank) - s.rank : 0,
    ]),
  );
};
