import dayjs from "dayjs";
import {
  IMatch,
  Match,
  MatchEvent,
  PlayerHistory,
  Ranking,
  TeamPlayer,
} from "../../models";

// a match is live from the first line of its sheet to its final score
export const isLiveMatch = (match: Match) =>
  !match.done && !!match.matchEvents?.length;

// a match stays one hour after its start: it may be late or not scored yet,
// but a score never entered must not block the next one
export const isUpcoming = (match: Match) =>
  !match.done && dayjs(match.time).isAfter(dayjs().subtract(1, "hour"));

// the match being played, else the next one, else the last one.
// The matches are sorted by time
export const getCurrentMatch = (matches: Match[]): Match | undefined =>
  matches.find(isLiveMatch) ?? matches.find(isUpcoming) ?? matches.at(-1);

export const getWinner = (match: IMatch): "A" | "B" | undefined => {
  if (match.forfeitA || match.forfeitB) return match.forfeitA ? "B" : "A";
  if (match.scoreA != match.scoreB) {
    return match.scoreA > match.scoreB ? "A" : "B";
  }
  return match.winnerA ? "A" : match.winnerB ? "B" : undefined;
};

export const MAX_SCORE = 100;

export const isValidScore = (score: string) =>
  /^\d{1,3}$/.test(score) && Number(score) <= MAX_SCORE;

export const getSheetScore = (match: Match) => {
  const goals = (match.matchEvents ?? []).filter((e) => e.type == "Goal");
  return {
    scoreA: goals.filter((e) => e.team == "A").length,
    scoreB: goals.filter((e) => e.team == "B").length,
  };
};

// the last event first during the match, then in the order of the match.
// Each goal gives the score, unless the sheet of a finished match is not complete
export const getTimeline = (match: Match) => {
  const total = getSheetScore(match);
  const hasScore =
    !match.done ||
    (total.scoreA == match.scoreA && total.scoreB == match.scoreB);
  let scoreA = 0;
  let scoreB = 0;
  const events = (match.matchEvents ?? []).map((event) => {
    if (event.type != "Goal") return { event };
    if (event.team == "A") scoreA++;
    else scoreB++;
    return { event, score: hasScore ? `${scoreA} – ${scoreB}` : undefined };
  });
  return match.done ? events : events.reverse();
};

// the rank of a team in the group of the match, else in the last one it played
export const getGroupRank = (
  { tourney, scores }: Ranking,
  teamId: number,
  squadId: number,
) => {
  const ranks = tourney.phases
    .flatMap((phase) => phase.squads)
    .filter((squad) => squad.type == "Ranking")
    .flatMap((squad) => {
      const score = scores.scoreSquads
        .find((s) => s.squadId == squad.id)
        ?.scores.find((s) => s.teamId == teamId);
      return score?.game ? [{ squad, rank: score.rank }] : [];
    });
  return ranks.find(({ squad }) => squad.id == squadId) ?? ranks.at(-1);
};

// done: shown like a real score, not dimmed like a simulated one
export const toLiveScore = (match: Match): IMatch => ({
  ...match,
  ...getSheetScore(match),
  done: true,
});

// one player by line: "9 Dupont"
export const parsePlayers = (players?: string) =>
  (players ?? "").split("\n").flatMap((line) => {
    const [, number, name] = line.trim().match(/^#?(\d+)[\s.:;,-]*(.*)$/) ?? [];
    return number ? [{ number: parseInt(number), name }] : [];
  });

// the fields give text, and "" when they are empty
export const toNumber = (value?: number | string | null) =>
  value === undefined || value === null || value === ""
    ? undefined
    : Number(value);

export interface RosterPlayer {
  number: number;
  name?: string;
  // permanent player
  playerId?: number;
}

export const isActivePlayer = (
  { endDate }: TeamPlayer,
  startTime?: Date | string,
) => !endDate || endDate >= dayjs(startTime).format("YYYY-MM-DD");

// who wears each number in a tourney
export const getRoster = ({
  roster = [],
  players,
  startTime,
}: {
  roster?: TeamPlayer[];
  // declared for the tourney only
  players?: string;
  startTime?: Date | string;
}) => {
  const hasNumber = ({ tourneyNumber }: TeamPlayer) =>
    tourneyNumber !== undefined && tourneyNumber !== null;
  const active = roster
    .filter((player) => !player.isAbsent && isActivePlayer(player, startTime))
    // same number: the one of the tourney first, then the first player to leave
    .sort(
      (a, b) =>
        Number(hasNumber(b)) - Number(hasNumber(a)) ||
        (a.endDate ?? "9999").localeCompare(b.endDate ?? "9999"),
    )
    .map((player) => ({
      number: player.tourneyNumber ?? player.number,
      name: player.name,
      playerId: player.playerId,
    }));
  const numbers = new Map<number, RosterPlayer>();
  [...parsePlayers(players), ...active].forEach((player) => {
    if (!numbers.has(player.number)) numbers.set(player.number, player);
  });
  return [...numbers.values()].sort((a, b) => a.number - b.number);
};

// the declared players, and the numbers found only in the events
export const getPlayerStats = (
  players: RosterPlayer[],
  events: MatchEvent[],
) => {
  const newPlayer = (player: RosterPlayer) => ({
    ...player,
    goals: 0,
    assists: 0,
    penalties: 0,
  });
  const stats = new Map(
    players.map((player) => [player.number, newPlayer(player)]),
  );
  const add = (
    key: "goals" | "assists" | "penalties",
    number?: number | null,
  ) => {
    if (number === undefined || number === null) return;
    const player = stats.get(number) ?? newPlayer({ number });
    player[key]++;
    stats.set(number, player);
  };
  events.forEach((event) => {
    if (event.type == "Goal") {
      add("goals", event.player);
      add("assists", event.assist1);
      add("assists", event.assist2);
    }
    if (event.type == "Penalty") {
      add("penalties", event.player);
    }
  });
  return [...stats.values()].map((player) => ({
    ...player,
    points: player.goals + player.assists,
  }));
};

// adds the tourneys, sorted by date: only for the permanent players, the
// others are not known from one tourney to another
export const getHistoryStats = (
  roster: TeamPlayer[],
  history: PlayerHistory[],
) => {
  const total = new Map<number, ReturnType<typeof getPlayerStats>[number]>();
  history.forEach(({ numbers, absents, players, startTime, events }) => {
    const tourneyRoster = roster.map((player) => ({
      ...player,
      tourneyNumber: numbers[player.id],
      isAbsent: absents.includes(player.id),
    }));
    getPlayerStats(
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
