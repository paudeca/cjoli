import { Chip } from "@heroui/react";
import { IMatch } from "../models";
import { useCJoli } from "../hooks/useCJoli";

interface ScoreBadgeProps {
  match: IMatch;
  mode: "A" | "B";
  className?: string;
}

const getColor = (match: IMatch, isA: boolean) => {
  if (match.forfeitA || match.forfeitB) {
    return !!match.forfeitA == isA ? "danger" : "success";
  }
  const diff = isA ? match.scoreA - match.scoreB : match.scoreB - match.scoreA;
  if (diff > 0 || (isA ? match.winnerA : match.winnerB)) {
    return "success";
  }
  return diff == 0 && !match.winnerA && !match.winnerB ? "warning" : "danger";
};

const ScoreBadge = ({ match, mode, className = "" }: ScoreBadgeProps) => {
  const { isXl } = useCJoli();
  const isA = mode == "A";

  return (
    <Chip
      variant="primary"
      color={getColor(match, isA)}
      className={`min-w-9 justify-center rounded-lg font-bold ${isXl ? "text-3xl" : "text-lg"} ${match.done ? "" : "opacity-60"} ${className}`}
    >
      {isA ? match.scoreA : match.scoreB}
    </Chip>
  );
};

export default ScoreBadge;
