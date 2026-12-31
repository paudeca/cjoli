import { useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import {
  useMatchLink,
  useClearWarning,
  useMatchRights,
  useMatchRow,
} from "./useMatchRow";
import CompareButton from "./CompareButton";
import SimulatedScore from "../../../components/SimulatedScore";
import EnterScoreButton from "../../match/EnterScoreButton";
import TryScoreButton from "../../match/TryScoreButton";
import ScoreButton from "./ScoreButton";
import dayjs from "dayjs";
import SimulationIcon from "../../../components/SimulationIcon";
import LiveChip from "./LiveChip";
import MatchSheetButton from "./MatchSheetButton";
import TeamCell from "./TeamCell";
import BetScore from "./BetScore";
import ScoreMatchView from "./ScoreMatchView";

const Score = () => {
  const { match, imatch } = useMatchRow();
  const { canEdit, canTry, showScore } = useMatchRights();

  if (showScore) {
    return <ScoreMatchView match={imatch} />;
  }
  if (canEdit) {
    return <EnterScoreButton match={match} />;
  }
  if (!canTry || !match.estimate) {
    return <span className="text-gray-500">-</span>;
  }
  return (
    <>
      <SimulatedScore score={match.estimate.scoreA} />-
      <SimulatedScore score={match.estimate.scoreB} />
    </>
  );
};

const ScoreCell = () => {
  const { match, done, teamA, teamB, clearMatch } = useMatchRow();
  const { canDelete, canTry } = useMatchRights();
  const warning = useClearWarning();
  return (
    <div className="flex items-center justify-center gap-1">
      {/* the others are compared on their own page */}
      {match.isEvent && teamA && teamB && (
        <CompareButton team={teamA} teamB={teamB} />
      )}
      <Score />
      {canTry && <TryScoreButton match={match} />}
      {done && canDelete && (
        <ScoreButton
          id={`btn-m${match.id}`}
          action="remove"
          warning={warning}
          onClick={() => clearMatch(match)}
        />
      )}
    </div>
  );
};

interface MatchRowDeskProps {
  index: number;
  rowSpan: number;
}

const MatchRowDesk = ({ index, rowSpan }: MatchRowDeskProps) => {
  const { getSquad } = useCJoli();
  const { match, imatch, isSimulation, hasLocation } = useMatchRow();
  const { isLive } = useMatchRights();
  const squad = getSquad(match.squadId);
  const { t } = useTranslation();
  const link = useMatchLink();
  return (
    <tr data-testid={`match-${match.id}`} {...link}>
      {index == 0 && (
        <td rowSpan={rowSpan} className="bg-white font-semibold">
          {dayjs(match.time).format("LT")}
        </td>
      )}
      <td>
        <div className="flex items-center">
          {!match.isEvent
            ? squad?.name
            : t("event.friendly", "🤝 Friendly match")}
          {isLive && <LiveChip />}
          {!match.done && !isLive && <SimulationIcon show={isSimulation} />}
          <BetScore match={match} />
          <span className="ms-auto">
            <MatchSheetButton isLink={!!link} />
          </span>
        </div>
        {match.location && (
          <div className="text-left text-sm text-gray-600 lg:hidden">
            {match.location}
          </div>
        )}
      </td>
      {hasLocation && <td className="max-lg:hidden">{match.location}</td>}
      <td>
        <TeamCell
          positionId={match.positionIdA}
          forfeit={imatch.forfeitA}
          penalty={match.penaltyA}
        />
      </td>
      <td>
        <ScoreCell />
      </td>
      <td>
        <TeamCell
          positionId={match.positionIdB}
          forfeit={imatch.forfeitB}
          penalty={match.penaltyB}
        />
      </td>
    </tr>
  );
};

export default MatchRowDesk;
