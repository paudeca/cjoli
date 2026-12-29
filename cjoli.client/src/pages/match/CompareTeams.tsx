import { useCJoli } from "../../hooks/useCJoli";
import { Match } from "../../models";
import CompareButton from "../home/match/CompareButton";

// only once both teams are known
const CompareTeams = ({ match }: { match: Match }) => {
  const { findTeam, getSquad } = useCJoli();
  const teamA = findTeam({ positionId: match.positionIdA });
  const teamB = findTeam({ positionId: match.positionIdB });
  if (!teamA || !teamB) return null;
  return (
    <CompareButton
      team={teamA}
      teamB={teamB}
      squad={getSquad(match.squadId)}
      hasText
    />
  );
};

export default CompareTeams;
