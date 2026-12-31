import { useQuery } from "@tanstack/react-query";
import useUid from "../../hooks/useUid";
import { Team } from "../../models";
import * as cjoliService from "../../services/cjoliService";

// the events of a team in all its tourneys
export const usePlayerHistory = (team: Team, enabled: boolean) => {
  const uid = useUid();
  const { data = [] } = useQuery({
    // again when a player changes
    queryKey: ["getPlayerHistory", uid, team.id, team.roster],
    queryFn: () => cjoliService.getPlayerHistory(uid, team.id),
    enabled,
  });
  return data;
};
