import type {
  Match,
  Score,
  Squad,
  Tourney,
} from "../../cjoli.client/src/models";

type Points = Pick<Tourney["config"], "win" | "neutral" | "loss">;

const isIn = ({ positionIdA, positionIdB }: Match, id: number) =>
  positionIdA == id || positionIdB == id;

const getOutcomes = (count: number): number[][] =>
  count == 0
    ? [[]]
    : getOutcomes(count - 1).flatMap((o) => [0, 1, 2].map((r) => [...o, r]));

// the fewest rivals which must pass over a number of points, whatever they try:
// each match gives points to one of them, or to both.
// undefined when there are too many cases to try them all
const countAbove = (
  matches: Match[],
  start: Map<number, number>,
  [max, { win, neutral, loss }]: [number, Points],
) => {
  let best = Infinity;
  let budget = 10000;
  const next = (index: number, points: Map<number, number>) => {
    const above = [...points.values()].filter((p) => p > max).length;
    if (above >= best || budget-- <= 0) return;
    if (index == matches.length) {
      best = above;
      return;
    }
    const { positionIdA: a, positionIdB: b } = matches[index];
    [
      [neutral - loss, neutral - loss],
      [win - loss, 0],
      [0, win - loss],
    ].forEach(([forA, forB]) =>
      next(
        index + 1,
        new Map(points)
          .set(a, points.get(a)! + forA)
          .set(b, points.get(b)! + forB),
      ),
    );
  };
  next(0, start);
  return budget > 0 ? best : undefined;
};

// the results of the team which are enough for a place, whatever the others do
const getEnough = (
  own: Match[],
  { win, neutral, loss }: Points,
  isSure: (outcome: number[], points: number) => boolean,
) => {
  const values = [loss, neutral, win];
  const outcomes = getOutcomes(own.length).map((outcome) => {
    const points = outcome.reduce((sum, r) => sum + values[r], 0);
    return { outcome, points, isSure: isSure(outcome, points) };
  });
  // all the ways to get these points are enough, not only one of them
  const [enough] = outcomes
    .filter(({ points }) =>
      outcomes.every((o) => o.points < points || o.isSure),
    )
    .sort((a, b) => a.points - b.points);
  return (
    enough && {
      wins: enough.outcome.filter((r) => r == 2).length,
      draws: enough.outcome.filter((r) => r == 1).length,
    }
  );
};

// the best place a team can still get in its group, and how
export const getPlan = (
  { config }: Tourney,
  squads: Squad[],
  [scores, index]: [Score[], number],
) => {
  const { win, neutral, loss, goalFor } = config;
  const me = scores[index];
  const matches = squads.flatMap((squad) => squad.matches);
  const toPlay = matches.filter((m) => !m.done);
  const own = toPlay.filter((m) => isIn(m, me.positionId));
  const others = toPlay.filter((m) => !isIn(m, me.positionId));
  const played = scores.reduce((sum, s) => sum + s.game, 0);
  if (
    own.length == 0 ||
    own.length > 7 ||
    // each goal counts: nobody can tell
    goalFor ||
    // a simulation: some matches to play are already in the scores
    played != 2 * (matches.length - toPlay.length)
  ) {
    return undefined;
  }

  // what the rivals can have at the end, once the team has won all its matches
  const max = me.total + own.length * win;
  const rivals = scores
    .filter((s) => s != me)
    .map(({ positionId, total }) => {
      const duels = own.filter((m) => isIn(m, positionId)).length;
      const count = others.filter((m) => isIn(m, positionId)).length;
      const now = total + duels * loss;
      return {
        ...{ positionId, total, count, now },
        low: now + count * loss,
        high: now + count * win,
      };
    });
  const isOpen = ({ low, high }: { low: number; high: number }) =>
    low <= max && high > max;
  const open = new Map(
    rivals.filter(isOpen).map(({ positionId, low }) => [positionId, low]),
  );
  // against a team which does not matter, an open rival can lose
  const above = countAbove(
    others.filter((m) => open.has(m.positionIdA) && open.has(m.positionIdB)),
    open,
    [max, config],
  );
  if (above === undefined) return undefined;
  const place = rivals.filter(({ low }) => low > max).length + above + 1;

  const enough = getEnough(own, config, (outcome, points) => {
    const against = [win, neutral, loss];
    const dangers = rivals.filter(({ positionId, total, count }) => {
      const gained = own.reduce(
        (sum, m, i) => sum + (isIn(m, positionId) ? against[outcome[i]] : 0),
        0,
      );
      return total + gained + count * win >= me.total + points;
    });
    return dangers.length < place;
  });
  return {
    place,
    enough,
    // for the first place, no rival can have more
    limits:
      place == 1 && !enough
        ? rivals.filter(isOpen).map(({ positionId, now, count }) => ({
            positionId,
            points: Math.round((max - now) * 10) / 10,
            count,
            // the only one left to play, besides the team
            against:
              count == 1
                ? others
                    .filter((m) => isIn(m, positionId))
                    .map((m) =>
                      m.positionIdA == positionId
                        ? m.positionIdB
                        : m.positionIdA,
                    )[0]
                : undefined,
          }))
        : [],
    canTie:
      !enough && rivals.some(({ low, high }) => low <= max && high >= max),
  };
};
