import { IMatch, Match } from "../../models";
import dayjs from "dayjs";
import { FieldValues, UseFormRegister } from "react-hook-form";
import { MatchRowProvider } from "../home/match/MatchRowContext";
import TeamName from "../../components/TeamName";
import ScoreBadge from "../../components/ScoreBadge";
import { useUser } from "../../hooks/useUser";
import SimulationIcon from "../../components/SimulationIcon";
import ScoreCellInput from "../home/match/ScoreCellInput";
import { useMatch } from "../../hooks/useMatch";
import useUid from "../../hooks/useUid";
import LiveChip from "../home/match/LiveChip";
import MatchSheetButton from "../home/match/MatchSheetButton";
import { isLiveMatch, toLiveScore } from "../match/matchSheet";
import ScoreProposal from "../match/ScoreProposal";
import ScoreButton from "../home/match/ScoreButton";

interface MatchCardProps {
  match: Match;
}

const MatchCard = ({ match }: MatchCardProps) => {
  const { isConnected, canScore, getLinkTeamId } = useUser();
  const uid = useUid();
  const { saveMatch, updateMatch, clearMatch, register } = useMatch(uid);

  const isSimulation = !!match.userMatch && !canScore;
  const isLive = isLiveMatch(match);
  const showLive = isLive && !canScore;
  // the managers of the teams give the score below, not a forecast
  const canEnter = canScore || (isConnected && !getLinkTeamId(match));
  const imatch: IMatch = isLive
    ? toLiveScore(match)
    : !match.done && isSimulation
      ? match.userMatch!
      : match;
  const done = isSimulation || match.done;
  const teams = [
    { team: "A", positionId: match.positionIdA },
    { team: "B", positionId: match.positionIdB },
  ] as const;

  return (
    <MatchRowProvider
      match={match}
      imatch={imatch}
      saveMatch={saveMatch}
      updateMatch={updateMatch}
      clearMatch={clearMatch}
      register={register as unknown as UseFormRegister<FieldValues>}
      done={done}
      isSimulation={isSimulation}
      hasLocation={!!match.location}
    >
      <div className="flex flex-col gap-1 rounded-xl border border-border bg-white p-2">
        <div className="flex items-center gap-1 text-sm text-gray-600">
          <span className="min-w-0 flex-1">
            {dayjs(match.time).format("dddd LL LT")}
            {match.location && ` · ${match.location}`}
          </span>
          {isLive && <LiveChip />}
          <SimulationIcon show={isSimulation && !isLive} />
          <MatchSheetButton />
        </div>
        {teams.map(({ team, positionId }) => (
          <div
            key={team}
            className="flex min-h-10 items-center justify-between gap-2"
          >
            <TeamName positionId={positionId} />
            {done || showLive ? (
              <ScoreBadge match={imatch} mode={team} />
            ) : canEnter ? (
              <ScoreCellInput match={match} team={team} />
            ) : (
              "-"
            )}
          </div>
        ))}
        {canEnter && (done || !showLive) && (
          <div className="mt-auto flex justify-end">
            <ScoreButton
              id={`btn-m${match.id}`}
              action={done ? "remove" : "save"}
              onClick={() => (done ? clearMatch(match) : saveMatch(match))}
            />
          </div>
        )}
        <ScoreProposal match={match} />
      </div>
    </MatchRowProvider>
  );
};

export default MatchCard;
