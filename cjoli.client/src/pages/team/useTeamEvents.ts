import { useCJoli } from "../../hooks/useCJoli";
import { Team } from "../../models";

// what the match sheets of the tourney say about a team
export const useTeamEvents = (team: Team) => {
  const { matches, findTeam } = useCJoli();
  return matches.flatMap((match) =>
    (match.matchEvents ?? []).filter(
      ({ team: side }) =>
        side &&
        findTeam({
          positionId: side == "A" ? match.positionIdA : match.positionIdB,
        })?.id == team.id,
    ),
  );
};
