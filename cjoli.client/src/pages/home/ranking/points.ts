import dayjs from "dayjs";
import { Match, Score, Squad, Tourney } from "../../../models";

export interface ScoreTable {
  tourney: Tourney;
  // the groups of the table
  squads: Squad[];
  scores: Score[];
  index: number;
}

const round = (value: number) => Math.round(value * 10) / 10;

const getMatches = (squads: Squad[], { positionId }: Score) =>
  squads
    .flatMap((squad) => squad.matches)
    .filter((m) => [m.positionIdA, m.positionIdB].includes(positionId));

const isForfeitOf = (match: Match, positionId: number) =>
  match.done &&
  (match.positionIdA == positionId ? match.forfeitA : match.forfeitB);

type PointKey = "win" | "neutral" | "loss" | "forfeit" | "goalFor";

// where the points of a team come from, same rules as Total on the server
export const getPointRows = ({
  tourney: { config },
  squads,
  scores,
  index,
}: ScoreTable) => {
  const score = scores[index];
  const forfeits = getMatches(squads, score).filter((m) =>
    isForfeitOf(m, score.positionId),
  ).length;
  const penalty =
    squads
      .flatMap((squad) => squad.positions)
      .find((p) => p.id == score.positionId)?.penalty ?? 0;
  const counts: [PointKey, number][] = [
    ["win", score.win],
    ["neutral", score.neutral],
    ["loss", score.loss - forfeits],
    ["forfeit", forfeits],
    // most tourneys do not count the goals
    ["goalFor", config.goalFor ? score.goalFor : 0],
  ];
  const results = counts
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({
      key,
      count,
      points: config[key],
      value: round(count * config[key]),
    }));
  // a rule can give points in another way
  const other = round(
    score.total + penalty - results.reduce((sum, r) => sum + r.value, 0),
  );
  return { results, removed: penalty, other };
};

// the teams just before and just after, when the points do not tell them apart
export const getTies = ({ squads, scores, index }: ScoreTable) => {
  const score = scores[index];
  return [index - 1, index + 1].flatMap((i) => {
    const other = scores[i];
    const type = other && score.sources?.[other.positionId]?.type;
    if (!type || type == "total" || !score.game || !other.game) return [];
    const isDirect = type.startsWith("direct") || type.endsWith("Direct");
    return [
      {
        other,
        type: isDirect ? "direct" : type,
        place: type == "equal" ? "equal" : i > index ? "ahead" : "behind",
        matches: isDirect
          ? getMatches(squads, other).filter(
              (m) => m.done && getMatches(squads, score).includes(m),
            )
          : [],
      },
    ];
  });
};

// what a team can still do in its group: undefined once it is over
export const getChances = (
  { tourney, squads, scores, index }: ScoreTable,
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
    gaps: rivals
      .filter((i) => scores[i])
      .map((i) => ({
        positionId: scores[i].positionId,
        points: round(Math.abs(scores[i].total - score.total)),
      })),
  };
};
