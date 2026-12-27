import { IMatch, Match, MatchEvent } from "../../models";

// a match is live from the first line of its sheet to its final score
export const isLiveMatch = (match: Match) =>
  !match.done && !!match.matchEvents?.length;

export const getSheetScore = (match: Match) => {
  const goals = (match.matchEvents ?? []).filter((e) => e.type == "Goal");
  return {
    scoreA: goals.filter((e) => e.team == "A").length,
    scoreB: goals.filter((e) => e.team == "B").length,
  };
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

// the declared players, and the numbers found only in the events
export const getPlayerStats = (
  players: { number: number; name?: string }[],
  events: MatchEvent[],
) => {
  const newPlayer = (number: number, name?: string) => ({
    number,
    name,
    goals: 0,
    assists: 0,
    penalties: 0,
  });
  const stats = new Map(
    players.map(({ number, name }) => [number, newPlayer(number, name)]),
  );
  const add = (
    key: "goals" | "assists" | "penalties",
    number?: number | null,
  ) => {
    if (number === undefined || number === null) return;
    const player = stats.get(number) ?? newPlayer(number);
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
