import { useCJoli } from "../../hooks/useCJoli";
import { Team } from "../../models";
import { getRoster } from "./matchSheet";

// the players of a team in the current tourney
export const useRoster = () => {
  const { tourney } = useCJoli();
  return (team?: Team) =>
    getRoster({
      roster: team?.roster,
      players: team?.datas?.players,
      startTime: tourney?.startTime,
    });
};
