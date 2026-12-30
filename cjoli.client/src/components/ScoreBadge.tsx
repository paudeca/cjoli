import { Chip } from "@heroui/react";
import { IMatch } from "../models";
import { getWinner } from "../pages/match/matchSheet";

interface ScoreBadgeProps {
  match: IMatch;
  mode: "A" | "B";
  className?: string;
}

const getColor = (match: IMatch, mode: "A" | "B") => {
  const winner = getWinner(match);
  if (!winner) return "bg-draw text-black";
  return winner == mode ? "bg-win text-white" : "bg-loss text-white";
};

const ScoreBadge = ({ match, mode, className = "" }: ScoreBadgeProps) => {
  const isA = mode == "A";

  return (
    <Chip
      variant="primary"
      className={`min-w-9 justify-center rounded-lg text-lg font-bold ${getColor(match, mode)} ${match.done ? "" : "opacity-60"} ${className}`}
    >
      {isA ? match.scoreA : match.scoreB}
    </Chip>
  );
};

export default ScoreBadge;
