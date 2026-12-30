import { useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import { useSimulation } from "../../../hooks/useSimulation";
import {
  useMatchLink,
  useClearWarning,
  useMatchRights,
  useMatchRow,
} from "./useMatchRow";
import CJoliTooltip from "../../../components/CJoliTooltip";
import CompareButton from "./CompareButton";
import { BracesAsterisk } from "react-bootstrap-icons";
import EnterScoreButton from "../../match/EnterScoreButton";
import ScoreButton from "./ScoreButton";
import dayjs from "dayjs";
import SimulationIcon from "../../../components/SimulationIcon";
import LiveChip from "./LiveChip";
import MatchSheetButton from "./MatchSheetButton";
import TeamCell from "./TeamCell";
import BetScore from "./BetScore";
import ScoreMatchView from "./ScoreMatchView";

const Score = () => {
  const { t } = useTranslation();
  const { match, imatch, teamA, teamB } = useMatchRow();
  const { canEdit, showScore } = useMatchRights();
  const { isOn } = useSimulation();

  if (showScore) {
    return <ScoreMatchView match={imatch} />;
  }
  if (canEdit) {
    return <EnterScoreButton match={match} />;
  }
  if (!isOn || !teamA || !teamB) {
    return <span className="text-gray-500">-</span>;
  }
  return (
    <CJoliTooltip info={t("match.simulated", "Simulated result")}>
      <span className="inline-flex items-center gap-1 text-gray-500">
        {match.estimate?.scoreA} - {match.estimate?.scoreB}
        <BracesAsterisk size={10} />
      </span>
    </CJoliTooltip>
  );
};

const ScoreCell = () => {
  const { getSquad } = useCJoli();
  const { match, done, teamA, teamB, clearMatch } = useMatchRow();
  const { canDelete } = useMatchRights();
  const warning = useClearWarning();
  return (
    <div className="flex items-center justify-center gap-1">
      {/* the others are compared on their own page */}
      {match.isEvent && teamA && teamB && (
        <CompareButton
          team={teamA}
          teamB={teamB}
          squad={getSquad(match.squadId)}
        />
      )}
      <Score />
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
