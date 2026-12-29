import { Chip } from "@heroui/react";
import { IMatch } from "../models";
import { useCJoli } from "../hooks/useCJoli";
import { getWinner } from "../pages/match/matchSheet";

interface ScoreBadgeProps {
  match: IMatch;
  mode: "A" | "B";
  className?: string;
}

const getColor = (match: IMatch, mode: "A" | "B") => {
  const winner = getWinner(match);
  if (!winner) return "warning";
  return winner == mode ? "success" : "danger";
};

const ScoreBadge = ({ match, mode, className = "" }: ScoreBadgeProps) => {
  const { isXl } = useCJoli();
  const isA = mode == "A";

  return (
    <Chip
      variant="primary"
      color={getColor(match, mode)}
      className={`min-w-9 justify-center rounded-lg font-bold ${isXl ? "text-3xl" : "text-lg"} ${match.done ? "" : "opacity-60"} ${className}`}
    >
      {isA ? match.scoreA : match.scoreB}
    </Chip>
  );
};

export default ScoreBadge;
