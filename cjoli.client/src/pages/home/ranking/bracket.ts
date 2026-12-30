import { Match, MatchType } from "../../../models";

const getRounds = (matches: Match[]) => {
  const sorted = [...matches].sort((a, b) => a.matchOrder - b.matchOrder);
  return (["Quarter", "Semi", "Final"] as MatchType[]).map((type) =>
    sorted.filter((m) => m.matchType == type),
  );
};

// one block by group of 4 places: the first one leads to the title, the next one
// to the places of the teams which lost in quarter.
// Each side of a block has its quarters, then the semi they lead to
export const getBlocks = (matches: Match[]) => {
  const [quarters, semis, finals] = getRounds(matches);
  const count = Math.max(
    Math.ceil(quarters.length / 4),
    Math.ceil(semis.length / 2),
    Math.ceil(finals.length / 2),
  );
  return Array.from({ length: count }, (_, i) => ({
    sides: [0, 1]
      .map((side) => ({
        quarters: quarters.slice(4 * i + 2 * side, 4 * i + 2 * side + 2),
        semi: semis.at(2 * i + side),
      }))
      .filter(({ quarters, semi }) => quarters.length > 0 || semi),
    finals: finals.slice(2 * i, 2 * i + 2),
  }));
};
