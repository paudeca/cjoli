import dayjs from "dayjs";
import type {
  PlayerHistory,
  TeamPlayer,
  Tourney,
} from "../../cjoli.client/src/models";
import { getPlayerStats, isActivePlayer, parsePlayers } from "./matchSheet.ts";
import type { GetTeam } from "./ranking";

export const getNumber = ({ tourneyNumber, number }: TeamPlayer) =>
  tourneyNumber ?? number;

export const newPlayer = (values: Partial<TeamPlayer>): TeamPlayer => ({
  id: 0,
  playerId: 0,
  name: "",
  number: 0,
  isAbsent: false,
  ...values,
});

// "31/12/2027" gives "2027-12-31", nothing when the day does not exist
export const parseDate = (text: string) => {
  const parts = text.trim().match(/^(\d{1,2})\D?(\d{1,2})\D?(\d{4})$/);
  if (!parts) return undefined;
  const [day, month] = parts.slice(1, 3).map((part) => part.padStart(2, "0"));
  const date = `${parts[3]}-${month}-${day}`;
  return dayjs(date).format("YYYY-MM-DD") == date ? date : undefined;
};

// a pasted list, one player by line: "9 Dupont"
export const readList = (text: string, roster: TeamPlayer[]) => {
  const added: TeamPlayer[] = [];
  const ignored: string[] = [];
  let known = 0;
  // the number of a player who leaves is free
  const isKnown = (name: string, number: number) =>
    [...roster.filter((p) => !p.endDate), ...added].some(
      (p) =>
        p.number == number || p.name.trim().toLowerCase() == name.toLowerCase(),
    );
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const [player] = parsePlayers(line);
      const name = player?.name.trim();
      // the limits of the server
      if (!name || name.length > 100 || player.number > 999) ignored.push(line);
      else if (isKnown(name, player.number)) known++;
      else added.push(newPlayer({ name, number: player.number }));
    });
  return { added, known, ignored };
};

// the tourney of the team just before this one
export const getLastTourney = (
  history: PlayerHistory[],
  { startTime }: Tourney,
) =>
  history.filter((h) => dayjs(h.startTime).isBefore(dayjs(startTime))).at(-1);

// only the players to change. last: like this tourney, else all of them present
export const getPresenceChanges = (
  players: TeamPlayer[],
  last?: PlayerHistory,
) =>
  players
    .map((player) => ({
      ...player,
      isAbsent: !!last?.absents.includes(player.id),
    }))
    .filter(({ isAbsent }, i) => isAbsent != players[i].isAbsent);

// the numbers of the match sheets that no present player wears
export const getUnknownNumbers = (
  tourney: Tourney,
  teamId: number,
  getTeam: GetTeam,
) => {
  const roster = tourney.teams.find(({ id }) => id == teamId)?.roster ?? [];
  // most teams have no player: all their numbers are unknown
  if (roster.length == 0) return [];
  return getPlayerStats(tourney, teamId, getTeam)
    .filter((p) => !p.name && p.points + p.penalties > 0)
    .map((stats) => ({
      stats,
      absent: roster.find(
        (p) =>
          p.isAbsent &&
          isActivePlayer(p, tourney.startTime) &&
          getNumber(p) == stats.number,
      ),
    }));
};
