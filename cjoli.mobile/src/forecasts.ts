import dayjs from "dayjs";
import type { Match, Ranking } from "../../cjoli.client/src/models";
import type {
  Forecast,
  MatchForecast,
} from "../../cjoli.client/src/models/Forecast";
import { t } from "./i18n.ts";

const getMatches = ({ tourney }: Ranking) =>
  tourney.phases
    .flatMap((phase) => phase.squads)
    .flatMap((squad) => squad.matches);

// same rule as the server: possible until the planned time of the match
export const isOpen = (match: Match, now = dayjs()) =>
  !match.done && dayjs(match.time).isAfter(now);

// also open without a player: the link to the page
export const canPlay = (ranking: Ranking) =>
  getMatches(ranking).some((match) => isOpen(match));

// the matches to guess by day (YYYY-MM-DD). The teams of the finals come later
export const getOpenDays = (ranking: Ranking, now = dayjs()) => {
  const teamIds = new Set(ranking.tourney.teams.map((team) => team.id));
  const known = new Set(
    ranking.tourney.phases
      .flatMap((phase) => phase.squads)
      .flatMap((squad) => squad.positions)
      .filter((position) => teamIds.has(position.teamId))
      .map((position) => position.id),
  );
  const days = new Map<string, Match[]>();
  getMatches(ranking)
    .filter(
      (m) =>
        isOpen(m, now) && known.has(m.positionIdA) && known.has(m.positionIdB),
    )
    .sort((a, b) => String(a.time).localeCompare(String(b.time)))
    .forEach((match) => {
      const day = dayjs(match.time).format("YYYY-MM-DD");
      days.set(day, [...(days.get(day) ?? []), match]);
    });
  return [...days];
};

export const countToFill = (
  days: [string, Match[]][],
  forecasts: Forecast[],
) => {
  const ids = new Set(forecasts.map((f) => f.matchId));
  return days.flatMap(([, matches]) => matches).filter((m) => !ids.has(m.id))
    .length;
};

export interface Reminder {
  day: string;
  // milliseconds
  date: number;
  count: number;
}

// one hour before the first match of each day, if a forecast is missing
export const getReminders = (
  ranking: Ranking,
  forecasts: Forecast[],
  now = dayjs(),
): Reminder[] =>
  getOpenDays(ranking, now).flatMap(([day, matches]) => {
    const count = countToFill([[day, matches]], forecasts);
    const first = getMatches(ranking)
      .map((m) => dayjs(m.time))
      .filter((time) => time.format("YYYY-MM-DD") == day)
      .reduce((a, b) => (b.isBefore(a) ? b : a));
    const date = first.subtract(1, "hour");
    return count && date.isAfter(now)
      ? [{ day, date: date.valueOf(), count }]
      : [];
  });

// the same rank for the same result, from a sorted list
export const addRanks = <T>(
  list: T[],
  isEqual: (a: T, b: T) => boolean,
): (T & { rank: number })[] =>
  list.map((item) => ({
    ...item,
    rank: list.findIndex((other) => isEqual(other, item)) + 1,
  }));

// like the website: the robot (0) is at its place by points, without a rank
export const getPlayers = ({ tourney, scores }: Ranking) => {
  const { scores: all = [], users = [] } = scores.bet ?? {};
  const players = addRanks(
    all.filter((s) => s.userId),
    (a, b) => a.score == b.score && a.perfect == b.perfect,
  );
  return all.map((score) => {
    const user = users.find((u) => u.id == score.userId);
    return {
      ...score,
      rank: players.find((p) => p.userId == score.userId)?.rank ?? 0,
      login: user?.login ?? t("robot"),
      teamId: user?.configs?.find((c) => c.tourneyId == tourney.id)
        ?.favoriteTeamId,
    };
  });
};

// something to guess, or a ranking to read
export const hasForecasts = (ranking: Ranking) =>
  canPlay(ranking) || getPlayers(ranking).some((player) => player.userId);

export type Player = ReturnType<typeof getPlayers>[number];

export const formatRank = (rank: number) =>
  ["🤖", "🥇", "🥈", "🥉"][rank] ?? `${rank}`;

// my points compared with the robot, which is absent before its first forecast
export const getRobotText = (players: Player[], mine: Player) => {
  const robot = players.find((p) => !p.userId);
  if (!robot) return undefined;
  const gap = mine.score - robot.score;
  if (gap == 0) return t("robotEven");
  return t(gap > 0 ? "robotAhead" : "robotBehind", { count: Math.abs(gap) });
};

// what the players saw, the most chosen first
export const getOpinions = (
  forecasts: MatchForecast[],
  nameA: string,
  nameB: string,
) => {
  const count = (isFor: (diff: number) => boolean) =>
    forecasts.filter((f) => isFor(f.scoreA - f.scoreB)).length;
  return [
    { count: count((diff) => diff > 0), team: nameA },
    { count: count((diff) => diff < 0), team: nameB },
    { count: count((diff) => diff == 0), team: undefined },
  ]
    .filter((o) => o.count > 0)
    .sort((a, b) => b.count - a.count)
    .map(({ count, team }) => {
      const percent = Math.round((100 * count) / forecasts.length);
      return team == undefined
        ? t("sawDraw", { percent })
        : t("sawWin", { percent, team });
    });
};
