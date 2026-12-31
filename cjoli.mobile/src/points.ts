import dayjs from "dayjs";
import type {
  Match,
  Score,
  Squad,
  Tourney,
} from "../../cjoli.client/src/models";
import { getScoreLabel } from "./compare.ts";
import { t } from "./i18n.ts";
import { getStats } from "./ranking.ts";

const round = (value: number) => Math.round(value * 10) / 10;

const getMatches = (squads: Squad[], { positionId }: Score) =>
  squads
    .flatMap((squad) => squad.matches)
    .filter((m) => [m.positionIdA, m.positionIdB].includes(positionId));

const isForfeitOf = (match: Match, positionId: number) =>
  match.done &&
  (match.positionIdA == positionId ? match.forfeitA : match.forfeitB);

// where the points of a team come from, same rules as Total on the server
export const getPointRows = (
  { config }: Tourney,
  squads: Squad[],
  score: Score,
) => {
  const forfeits = getMatches(squads, score).filter((m) =>
    isForfeitOf(m, score.positionId),
  ).length;
  const penalty =
    squads
      .flatMap((squad) => squad.positions)
      .find((p) => p.id == score.positionId)?.penalty ?? 0;
  const { win, neutral, goalFor } = score;
  const loss = score.loss - forfeits;
  const results = [
    { label: t("wins", { count: win }), count: win, points: config.win },
    {
      label: t("draws", { count: neutral }),
      count: neutral,
      points: config.neutral,
    },
    { label: t("losses", { count: loss }), count: loss, points: config.loss },
    {
      label: `${t("forfeit")} : ${forfeits}`,
      count: forfeits,
      points: config.forfeit,
    },
    {
      label: `${t("statGoalFor")} : ${goalFor}`,
      // most tourneys do not count the goals
      count: config.goalFor ? goalFor : 0,
      points: config.goalFor,
    },
  ].filter(({ count }) => count > 0);
  const rows = results.map(({ label, count, points }) => ({
    label: `${label} × ${points}`,
    value: round(count * points),
  }));
  if (penalty) rows.push({ label: t("removedPoints"), value: -penalty });
  // a rule can give points in another way
  const rest = round(score.total - rows.reduce((sum, r) => sum + r.value, 0));
  return rest ? [...rows, { label: t("otherPoints"), value: rest }] : rows;
};

// why a team is ahead of another one, or behind it
const getReason = (
  tourney: Tourney,
  squads: Squad[],
  [score, other]: [Score, Score],
) => {
  const { type } = score.sources[other.positionId];
  if (type == "youngest") return t("youngestTeam");
  if (type.startsWith("direct") || type.endsWith("Direct")) {
    const labels = getMatches(squads, other)
      .filter((m) => m.done && getMatches(squads, score).includes(m))
      .map((m) => getScoreLabel(m, m.positionIdA == score.positionId));
    return [t("directMatch"), labels.join(", ")].filter(Boolean).join(" ");
  }
  const stat = getStats(tourney).find(({ key }) => key == type);
  if (!stat) return "";
  const [a, b] = [score, other].map((s) => Number(s[stat.key]));
  return `${stat.info} ${t("against", { a, b })}`;
};

// the teams just before and just after, when the points do not tell them apart
export const getTies = (
  tourney: Tourney,
  squads: Squad[],
  [scores, index]: [Score[], number],
) => {
  const score = scores[index];
  return [index - 1, index + 1].flatMap((i) => {
    const other = scores[i];
    const type = other && score.sources?.[other.positionId]?.type;
    if (!type || type == "total" || !score.game || !other.game) return [];
    const isEqual = type == "equal";
    return [
      {
        positionId: other.positionId,
        place: isEqual
          ? ("equal" as const)
          : i > index
            ? ("ahead" as const)
            : ("behind" as const),
        reason: isEqual ? "" : getReason(tourney, squads, [score, other]),
      },
    ];
  });
};

// what a team can still do in its group: undefined once it is over
export const getChances = (
  tourney: Tourney,
  squads: Squad[],
  [scores, index]: [Score[], number],
  now = dayjs(),
) => {
  const score = scores[index];
  // the matches of a simulation are already in the score
  const remaining = getMatches(squads, score).length - score.game;
  // in a past tourney, a match never scored will not be played
  if (remaining <= 0 || now.isAfter(tourney.endTime, "day")) return undefined;
  const { win, goalFor } = tourney.config;
  // the first one, and the one just before; the first one looks behind it
  const rivals = index == 0 ? [1] : [...new Set([0, index - 1])];
  return {
    remaining,
    // no limit when each goal counts
    max: goalFor ? undefined : round(score.total + remaining * win),
    gaps: rivals.flatMap((i) =>
      scores[i]
        ? [
            {
              positionId: scores[i].positionId,
              isAhead: index == 0,
              points: round(Math.abs(scores[i].total - score.total)),
            },
          ]
        : [],
    ),
  };
};
