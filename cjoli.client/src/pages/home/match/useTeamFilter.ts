import { useCallback, useState } from "react";
import { useCJoli } from "../../../hooks/useCJoli";
import { useUser } from "../../../hooks/useUser";

// only the matches of my team, without the meals and the resurfacings
export const useTeamFilter = () => {
  const { findTeam, getTeam } = useCJoli();
  const { userConfig } = useUser();
  const [onlyMine, setOnlyMine] = useState(false);
  const myTeamId = getTeam(userConfig.favoriteTeamId)?.id;
  const teamId = onlyMine ? myTeamId : undefined;

  const isFiltered = useCallback(
    (positionIds: number[], isMatch: boolean) =>
      !teamId ||
      (isMatch &&
        positionIds.some(
          (positionId) => findTeam({ positionId })?.id == teamId,
        )),
    [teamId, findTeam],
  );
  return { hasMyTeam: !!myTeamId, onlyMine, setOnlyMine, isFiltered };
};
