import type { Score } from "../../cjoli.client/src/models";

const FEWER_IS_BETTER: (keyof Score)[] = ["goalAgainst", "penalty"];

// a team next to all of them, by match: undefined when it says nothing
export const getAverage = (key: keyof Score, score: Score, all?: Score) => {
  // always 0 for all the teams together
  if (!all?.game || !score.game || key == "goalDiff") return undefined;
  const value = Number(score[key]) / score.game;
  const average = Number(all[key]) / all.game;
  // the whole bar: the team with the most
  const max = Math.max(value, average, score.ranks?.[key]?.maxRatio ?? 0);
  if (!max) return undefined;
  return {
    value: value / max,
    average: average / max,
    isBetter: FEWER_IS_BETTER.includes(key)
      ? value <= average
      : value >= average,
  };
};

// too few matches would tell nothing
const MIN_MATCHES = 4;
const MIN_FACTOR = 1.2;

// only what is good: these are children. No factor: no goal against at all
export const getStrengths = (score: Score, all?: Score) => {
  if (!all?.game || score.game < MIN_MATCHES) return [];
  const attack = score.goalFor / score.game / (all.goalFor / all.game);
  const defence = all.goalAgainst / all.game / (score.goalAgainst / score.game);
  return [
    { key: "attack" as const, factor: attack },
    { key: "defence" as const, factor: defence },
  ]
    .filter(({ factor }) => factor >= MIN_FACTOR)
    .map(({ key, factor }) => ({
      key,
      factor: Number.isFinite(factor) ? factor : undefined,
    }));
};
