import dayjs from "dayjs";
import type {
  Match,
  MatchEvent,
  MatchEventType,
  PlayerHistory,
  TeamPlayer,
  Tourney,
} from "../../cjoli.client/src/models";
import { t } from "./i18n.ts";
import { getTeamMatches } from "./matches.ts";
import type { GetTeam } from "./ranking";

export const EVENT_ICONS: Record<MatchEventType, string> = {
  Start: "▶️",
  Goal: "🏒",
  Penalty: "🟥",
  Note: "📝",
};

export const getLabels = (): Record<MatchEventType, string> => ({
  Start: t("start"),
  Goal: t("goal"),
  Penalty: t("penalty"),
  Note: t("note"),
});

// the last event first during the match, then in the order of the match.
// Each goal gives the score, unless the sheet of a finished match is not complete
export const getTimeline = (match: Match) => {
  const events = match.matchEvents ?? [];
  const countGoals = (team: "A" | "B") =>
    events.filter((e) => e.type == "Goal" && e.team == team).length;
  const hasScore =
    !match.done ||
    (countGoals("A") == match.scoreA && countGoals("B") == match.scoreB);
  let scoreA = 0;
  let scoreB = 0;
  const lines = events.map((event) => {
    if (event.type != "Goal") return { event };
    if (event.team == "A") scoreA++;
    else scoreB++;
    return { event, score: hasScore ? `${scoreA} – ${scoreB}` : undefined };
  });
  return match.done ? lines : lines.reverse();
};

// what is lost with the sheet of a match, before the admin confirms
export const getSheetLoss = (match: Match, hasTournify: boolean) => {
  const events = match.matchEvents ?? [];
  const count = (type: MatchEventType) =>
    events.filter((e) => e.type == type).length;
  const [goals, penalties, notes] = [
    count("Goal"),
    count("Penalty"),
    count("Note"),
  ];
  const list = [
    match.done &&
      t("lostScore", { score: `${match.scoreA} - ${match.scoreB}` }),
    goals > 0 && t("countGoals", { count: goals }),
    penalties > 0 && t("countPenalties", { count: penalties }),
    notes > 0 && t("countNotes", { count: notes }),
  ].filter(Boolean);
  return [
    list.length > 0 && t("willLose", { list: list.join(", ") }),
    !match.done && t("upcomingAgain"),
    // the next update from Tournify gives the score again
    match.done && hasTournify && t("tournifyScoreBack"),
  ]
    .filter(Boolean)
    .join("\n\n");
};

const getPositionId = (match: Match, { team }: MatchEvent) =>
  team == "A" ? match.positionIdA : match.positionIdB;

export const getEventTitle = ({ type }: MatchEvent) => getLabels()[type];

// for the screen readers, which do not see the side of the team
export const getEventTeam = (
  match: Match,
  event: MatchEvent,
  getTeam: GetTeam,
) => (event.team ? getTeam(getPositionId(match, event)).name : "");

interface RosterPlayer {
  number: number;
  name: string;
  // permanent player
  playerId?: number;
}

// one player by line: "9 Dupont"
export const parsePlayers = (players?: string | null) =>
  (players ?? "")
    .split("\n")
    .map((line) => line.trim().match(/^#?(\d+)[\s.:;,-]*(.*)$/))
    .flatMap((line): RosterPlayer[] =>
      line ? [{ number: Number(line[1]), name: line[2] }] : [],
    );

// still in the team at the start of the tourney
export const isActivePlayer = (
  { endDate }: TeamPlayer,
  startTime?: Date | string,
) => !endDate || endDate >= dayjs(startTime).format("YYYY-MM-DD");

// who wears each number in a tourney, same rules as getRoster on the web
const getRoster = ({
  roster = [],
  players,
  startTime,
}: {
  roster?: TeamPlayer[];
  // declared for the tourney only
  players?: string | null;
  startTime?: Date | string;
}) => {
  const declared = parsePlayers(players);
  const permanent = roster
    .filter((p) => !p.isAbsent && isActivePlayer(p, startTime))
    // same number: the one of the tourney first, then the first player to leave
    .sort(
      (a, b) =>
        Number(b.tourneyNumber != null) - Number(a.tourneyNumber != null) ||
        (a.endDate ?? "9999").localeCompare(b.endDate ?? "9999"),
    )
    .map(({ tourneyNumber, number, name, playerId }) => ({
      number: tourneyNumber ?? number,
      name,
      playerId,
    }));
  const numbers = new Map<number, RosterPlayer>();
  [...declared, ...permanent].forEach((player) => {
    if (!numbers.has(player.number)) numbers.set(player.number, player);
  });
  return [...numbers.values()];
};

const getTeamRoster = (
  { teams, startTime }: Tourney,
  teamId: number | undefined,
) => {
  const team = teams.find((t) => t.id == teamId);
  return getRoster({
    roster: team?.roster,
    players: team?.datas?.players,
    startTime,
  });
};

export const getPlayerName = (
  tourney: Tourney,
  teamId: number | undefined,
  number: number,
) => getTeamRoster(tourney, teamId).find((p) => p.number == number)?.name;

export interface PlayerStats extends RosterPlayer {
  goals: number;
  assists: number;
  points: number;
  penalties: number;
}
export type PlayerStat = "goals" | "assists" | "points" | "penalties";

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

// the known players, and the numbers found only in the match sheets
const countStats = (players: RosterPlayer[], events: MatchEvent[]) => {
  const newPlayer = (player: RosterPlayer): PlayerStats => ({
    ...player,
    goals: 0,
    assists: 0,
    points: 0,
    penalties: 0,
  });
  const stats = new Map(players.map((p) => [p.number, newPlayer(p)]));
  const add = (
    key: "goals" | "assists" | "penalties",
    number?: number | null,
  ) => {
    if (number == null) return;
    const player = stats.get(number) ?? newPlayer({ number, name: "" });
    player[key]++;
    player.points = player.goals + player.assists;
    stats.set(number, player);
  };
  events.forEach((event) => {
    if (event.type == "Goal") {
      add("goals", event.player);
      add("assists", event.assist1);
      add("assists", event.assist2);
    }
    if (event.type == "Penalty") add("penalties", event.player);
  });
  return [...stats.values()];
};

// what the match sheets say about a team
const getTeamSheets = (tourney: Tourney, teamId: number, getTeam: GetTeam) =>
  getTeamMatches(tourney, teamId, getTeam).map((match) => ({
    match,
    events: (match.matchEvents ?? []).filter(
      (e) => e.team && getTeam(getPositionId(match, e)).id == teamId,
    ),
  }));

export const getPlayerStats = (
  tourney: Tourney,
  teamId: number,
  getTeam: GetTeam,
) =>
  sortPlayers(
    countStats(
      getTeamRoster(tourney, teamId),
      getTeamSheets(tourney, teamId, getTeam).flatMap(({ events }) => events),
    ),
    "points",
  );

// adds the tourneys, sorted by date: only for the permanent players, the
// others are not known from one tourney to another. Same rules as on the web
export const getHistoryStats = (
  roster: TeamPlayer[],
  history: PlayerHistory[],
) => {
  const total = new Map<number, PlayerStats>();
  history.forEach(({ numbers, absents, players, startTime, events }) => {
    const tourneyRoster = roster.map((player) => ({
      ...player,
      tourneyNumber: numbers[player.id],
      isAbsent: absents.includes(player.id),
    }));
    countStats(
      getRoster({ roster: tourneyRoster, players, startTime }),
      events,
    ).forEach((stats) => {
      if (!stats.playerId) return;
      const previous = total.get(stats.playerId);
      total.set(stats.playerId, {
        ...stats,
        goals: stats.goals + (previous?.goals ?? 0),
        assists: stats.assists + (previous?.assists ?? 0),
        points: stats.points + (previous?.points ?? 0),
        penalties: stats.penalties + (previous?.penalties ?? 0),
      });
    });
  });
  // the usual number, a tourney can have another one
  return [...total.values()].map((stats) => ({
    ...stats,
    number:
      roster.find((p) => p.playerId == stats.playerId)?.number ?? stats.number,
  }));
};

const hasStat = ({ points, penalties }: PlayerStats) => points + penalties > 0;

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
        .filter((p) => p.playerId == playerId && hasStat(p))
        .map((stats) => ({ ...stats, season })),
    );

// the matches where the sheet names the player
export const getPlayerMatches = (
  tourney: Tourney,
  teamId: number,
  getTeam: GetTeam,
  player: RosterPlayer,
) => {
  // the number can be another one in this tourney
  const number = player.playerId
    ? getTeamRoster(tourney, teamId).find((p) => p.playerId == player.playerId)
        ?.number
    : player.number;
  return getTeamSheets(tourney, teamId, getTeam).flatMap(({ match, events }) =>
    countStats([], events)
      .filter((p) => p.number == number)
      .map((stats) => ({ match, stats })),
  );
};

// the best players of the tourney, the same rank for the same value
// The page is public and they are children: their number, not their name
export const getScorers = (
  tourney: Tourney,
  getTeam: GetTeam,
  key: PlayerStat,
) => {
  const players = sortPlayers(
    tourney.teams.flatMap(({ id }) =>
      getPlayerStats(tourney, id, getTeam)
        .filter((p) => p[key] > 0)
        .map((p) => ({ ...p, name: "", teamId: id })),
    ),
    key,
  );
  return players.map((p) => ({
    ...p,
    rank: players.findIndex((other) => other[key] == p[key]) + 1,
  }));
};

export const getEventDetails = (
  tourney: Tourney,
  match: Match,
  event: MatchEvent,
  getTeam: GetTeam,
) => {
  const teamId = getTeam(getPositionId(match, event)).id;
  const getPlayer = (number?: number | null) =>
    number == null
      ? undefined
      : `#${number} ${getPlayerName(tourney, teamId, number) ?? ""}`.trim();
  const assists = [event.assist1, event.assist2]
    .map(getPlayer)
    .filter(Boolean)
    .join(", ");
  return [
    getPlayer(event.player),
    assists && t("passes", { players: assists }),
    event.text,
  ]
    .filter(Boolean)
    .join(" · ");
};
