import { useCJoli } from "../../../hooks/useCJoli";
import {
  useMatchLink,
  useClearWarning,
  useMatchRights,
  useMatchRow,
} from "./useMatchRow";
import CompareButton from "./CompareButton";
import dayjs from "dayjs";
import SimulationIcon from "../../../components/SimulationIcon";
import ScoreButton from "./ScoreButton";
import { useTranslation } from "react-i18next";
import EnterScoreButton from "../../match/EnterScoreButton";
import TryScoreButton from "../../match/TryScoreButton";
import SimulatedScore from "../../../components/SimulatedScore";
import LiveChip from "./LiveChip";
import MatchSheetButton from "./MatchSheetButton";
import TeamCell from "./TeamCell";
import BetScore from "./BetScore";
import ScoreBadge from "../../../components/ScoreBadge";

const Header = () => {
  const { getSquad } = useCJoli();
  const { match, teamA, teamB, isSimulation } = useMatchRow();
  const { isLive } = useMatchRights();
  const squad = getSquad(match.squadId);
  const { t } = useTranslation();
  return (
    <div className="col-span-3 flex items-center gap-1 text-sm text-gray-600">
      <span className="min-w-0 flex-1">
        <b className="text-base text-black">{dayjs(match.time).format("LT")}</b>
        {" · "}
        {!match.isEvent
          ? squad?.name
          : t("event.friendly", "🤝 Friendly match")}
        {match.location && ` · ${match.location}`}
      </span>
      {isLive && <LiveChip />}
      {!match.done && !isLive && <SimulationIcon show={isSimulation} />}
      <BetScore match={match} />
      <MatchSheetButton isLink={!!useMatchLink()} />
      {/* the others are compared on their own page */}
      {match.isEvent && teamA && teamB && (
        <CompareButton team={teamA} teamB={teamB} />
      )}
    </div>
  );
};

const Score = ({ team }: { team: "A" | "B" }) => {
  const { match, imatch } = useMatchRow();
  const { canEdit, canTry, showScore } = useMatchRights();
  if (showScore) {
    return <ScoreBadge match={imatch} mode={team} />;
  }
  if (canEdit) {
    // keeps the column
    return <span />;
  }
  if (!canTry || !match.estimate) {
    return <span className="text-gray-500">-</span>;
  }
  return (
    <SimulatedScore
      score={team == "A" ? match.estimate.scoreA : match.estimate.scoreB}
    />
  );
};

const Action = () => {
  const { match, done, clearMatch } = useMatchRow();
  const { canEdit, canDelete, canTry } = useMatchRights();
  const warning = useClearWarning();
  return (
    <div className="col-start-3 row-span-2 row-start-2 flex items-center">
      {done && canDelete && (
        <ScoreButton
          id={`btn-m${match.id}`}
          action="remove"
          warning={warning}
          onClick={() => clearMatch(match)}
        />
      )}
      {!done && canEdit && <EnterScoreButton match={match} />}
      {canTry && <TryScoreButton match={match} />}
    </div>
  );
};

const MatchRowMobile = () => {
  const { match, imatch } = useMatchRow();
  const link = useMatchLink();
  return (
    <div
      {...link}
      data-testid={`match-${match.id}`}
      className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 rounded-xl border border-border bg-white p-2 ${link?.className ?? ""}`}
    >
      <Header />
      <TeamCell
        positionId={match.positionIdA}
        forfeit={imatch.forfeitA}
        penalty={match.penaltyA}
      />
      <Score team="A" />
      <Action />
      <TeamCell
        positionId={match.positionIdB}
        forfeit={imatch.forfeitB}
        penalty={match.penaltyB}
      />
      <Score team="B" />
    </div>
  );
};

export default MatchRowMobile;
