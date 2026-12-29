import dayjs from "dayjs";
import { Match, Rank, Ranking } from "../../models";
import { getWinner } from "../match/matchSheet";

// the robot alone (0) is not a game
export const hasForecasts = (ranking?: Ranking) =>
  !!ranking?.scores.bet?.scores.some((score) => score.userId);

export interface Place {
  // the match which gives the place
  match?: Match;
  // only once the place is won
  positionId?: number;
}

export const getPlace = (
  rank: Rank,
  { tourney, scores }: Ranking,
  now = dayjs(),
): Place => {
  const squad = tourney.phases
    .flatMap((phase) => phase.squads)
    .find((s) => s.id == rank.squadId);
  const score = scores.scoreSquads.find((s) => s.squadId == rank.squadId)
    ?.scores[rank.value - 1];
  const matches = squad?.matches ?? [];

  if (squad?.type == "Bracket") {
    // each final gives two places: 1 and 2, then 3 and 4...
    const match = matches
      .filter((m) => m.matchType == "Final")
      .sort((a, b) => a.matchOrder - b.matchOrder)[
      Math.floor((rank.value - 1) / 2)
    ];
    if (!match?.done) return { match };
    const winner = getWinner(match);
    // a draw without a winner: the choice of the server
    if (!winner) return { match, positionId: score?.positionId };
    const isA = (winner == "A") == (rank.value % 2 == 1);
    return { match, positionId: isA ? match.positionIdA : match.positionIdB };
  }

  const match = [...matches]
    .sort((a, b) => String(a.time).localeCompare(String(b.time)))
    .at(-1);
  // in a past tourney, a match never scored does not hide the places
  const isOver = now.isAfter(tourney.endTime, "day");
  const isKnown = !!score?.game && (isOver || matches.every((m) => m.done));
  return { match, positionId: isKnown ? score.positionId : undefined };
};
