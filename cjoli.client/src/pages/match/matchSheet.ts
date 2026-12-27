import { IMatch, Match } from "../../models";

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
