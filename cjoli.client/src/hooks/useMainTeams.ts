import { useQuery } from "@tanstack/react-query";
import { getTeams } from "../services/cjoliService";

// all the clubs, not only the teams of the tourney: its host may not play
export const useMainTeams = (enabled = true) =>
  useQuery({
    queryKey: ["getMainTeams"],
    queryFn: getTeams,
    enabled,
    staleTime: 5 * 60 * 1000,
  }).data ?? [];
