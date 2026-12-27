import useScreenSize from "../../../hooks/useScreenSize";
import { IMatch, Match } from "../../../models";
import { useCJoli } from "../../../hooks/useCJoli";
import { useUser } from "../../../hooks/useUser";
import { FieldValues, UseFormRegister } from "react-hook-form";
import { MatchRowProvider } from "./MatchRowContext";
import { isLiveMatch, toLiveScore } from "../../match/matchSheet";
import MatchRowDesk from "./MatchRowDesk";
import MatchRowMobile from "./MatchRowMobile";

export interface MatchRowProps {
  match: Match;
  rowSpan: number;
  index: number;
  saveMatch: (match: Match) => Promise<void>;
  updateMatch: (match: Match) => Promise<void>;
  clearMatch: (match: Match) => Promise<void>;
  register: UseFormRegister<FieldValues>;
  hasLocation: boolean;
  modeCast?: boolean;
}

const MatchRow = ({
  match,
  rowSpan,
  index,
  saveMatch,
  updateMatch,
  clearMatch,
  register,
  hasLocation,
  modeCast,
}: MatchRowProps) => {
  const { findTeam } = useCJoli();
  const { isMobile } = useScreenSize();
  const { isAdmin, userConfig } = useUser();

  const hasUserMatch =
    match.userMatch && (!isAdmin || (isAdmin && userConfig.useCustomEstimate));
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
      saveMatch={saveMatch}
      updateMatch={updateMatch}
      clearMatch={clearMatch}
      register={register}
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
