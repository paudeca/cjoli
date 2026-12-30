import useScreenSize from "../../../hooks/useScreenSize";
import { IMatch, Match } from "../../../models";
import { useCJoli } from "../../../hooks/useCJoli";
import { useUser } from "../../../hooks/useUser";
import { MatchRowProvider } from "./MatchRowContext";
import { isLiveMatch, toLiveScore } from "../../match/matchSheet";
import MatchRowDesk from "./MatchRowDesk";
import MatchRowMobile from "./MatchRowMobile";

export interface MatchRowProps {
  match: Match;
  rowSpan: number;
  index: number;
  clearMatch: (match: Match) => Promise<void>;
  hasLocation: boolean;
  modeCast?: boolean;
}

const MatchRow = ({
  match,
  rowSpan,
  index,
  clearMatch,
  hasLocation,
  modeCast,
}: MatchRowProps) => {
  const { findTeam } = useCJoli();
  const { isMobile } = useScreenSize();
  const { canScore } = useUser();

  const hasUserMatch = match.userMatch && !canScore;
  const imatch: IMatch = match.done
    ? match
    : isLiveMatch(match)
      ? toLiveScore(match)
      : match.userMatch && hasUserMatch
        ? match.userMatch
        : match;
  const done = hasUserMatch || match.done;
  const isSimulation = !!hasUserMatch;
  const teamA = findTeam({ positionId: match.positionIdA });
  const teamB = findTeam({ positionId: match.positionIdB });

  return (
    <MatchRowProvider
      match={match}
      imatch={imatch}
      clearMatch={clearMatch}
      teamA={teamA}
      teamB={teamB}
      done={done}
      isSimulation={isSimulation}
      hasLocation={hasLocation}
      modeCast={modeCast}
    >
      {isMobile && <MatchRowMobile />}
      {!isMobile && <MatchRowDesk index={index} rowSpan={rowSpan} />}
    </MatchRowProvider>
  );
};

export default MatchRow;
