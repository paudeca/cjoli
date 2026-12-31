import { useCJoli } from "../../hooks/useCJoli";
import { Team } from "../../models";
import { TeamSheet } from "./players";

// what the match sheets of the tourney say about a team
export const useTeamSheets = () => {
  const { matches, findTeam } = useCJoli();
  return (team: Team): TeamSheet[] =>
    matches.map((match) => ({
      match,
      events: (match.matchEvents ?? []).filter(
        ({ team: side }) =>
          side &&
          findTeam({
            positionId: side == "A" ? match.positionIdA : match.positionIdB,
          })?.id == team.id,
      ),
    }));
};

export const useTeamEvents = (team: Team) =>
  useTeamSheets()(team).flatMap(({ events }) => events);
