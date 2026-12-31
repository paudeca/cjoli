import {
  Match,
  MatchEvent,
  PlayerHistory,
  Team,
  TeamPlayer,
} from "../../models";
import {
  getHistoryStats,
  getPlayerStats,
  RosterPlayer,
} from "../match/matchSheet";

export type PlayerStats = ReturnType<typeof getPlayerStats>[number];
export type PlayerStat = "goals" | "assists" | "points" | "penalties";

// what the sheet of a match says about a team
export interface TeamSheet {
  match: Match;
  events: MatchEvent[];
}

export const sortPlayers = <T extends PlayerStats>(
  players: T[],
  key: PlayerStat,
) =>
  [...players].sort(
    (a, b) =>
      b[key] - a[key] ||
      b.points - a.points ||
      b.goals - a.goals ||
      a.number - b.number,
  );

// the best players of the tourney, the same rank for the same value
// The page is public and they are children: their number, not their name
export const getScorers = (
  teams: { team: Team; players: PlayerStats[] }[],
  key: PlayerStat,
) => {
  const players = sortPlayers(
    teams.flatMap(({ team, players }) =>
      players.filter((p) => p[key] > 0).map((p) => ({ ...p, name: "", team })),
    ),
    key,
  );
  return players.map((p) => ({
    ...p,
    rank: players.findIndex((other) => other[key] == p[key]) + 1,
  }));
};

// the matches where the sheet names the player
export const getPlayerMatches = (
  roster: RosterPlayer[],
  sheets: TeamSheet[],
  player: RosterPlayer,
) => {
  // the number can be another one in this tourney
  const number = player.playerId
    ? roster.find((p) => p.playerId == player.playerId)?.number
    : player.number;
  return sheets.flatMap(({ match, events }) =>
    getPlayerStats([], events)
      .filter((p) => p.number == number)
      .map((stats) => ({ match, stats })),
  );
};

// a permanent player in each season, the last one first
export const getSeasonStats = (
  roster: TeamPlayer[],
  history: PlayerHistory[],
  playerId: number,
) =>
  [...new Set(history.map(({ season }) => season))]
    .reverse()
    .flatMap((season) =>
      getHistoryStats(
        roster,
        history.filter((h) => h.season == season),
      )
        .filter((p) => p.playerId == playerId && p.points + p.penalties > 0)
        .map((stats) => ({ ...stats, season })),
    );
