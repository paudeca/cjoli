import { Chip } from "@heroui/react";

const PenaltyBadge = ({ penalty }: { penalty: number }) => {
  if (!penalty) {
    return null;
  }
  return (
    <Chip variant="soft" color="warning" className="ms-2 select-none">
      {penalty}P
    </Chip>
  );
};

export default PenaltyBadge;
