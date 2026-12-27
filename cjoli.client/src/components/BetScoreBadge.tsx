import { Chip } from "@heroui/react";

const BetScoreBadge = ({ score }: { score: number }) => {
  return (
    <Chip
      variant="primary"
      color={score >= 5 ? "success" : score >= 1 ? "warning" : "danger"}
      className="mx-1"
    >
      +{score}
    </Chip>
  );
};

export default BetScoreBadge;
