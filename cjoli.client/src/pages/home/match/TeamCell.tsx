import { Chip } from "@heroui/react";
import TeamName from "../../../components/TeamName";
import { Trans } from "react-i18next";
import PenaltyBadge from "../../../components/PenaltyBadge";
import { useCJoli } from "../../../hooks/useCJoli";

const TeamCell = ({
  positionId,
  forfeit,
  penalty,
}: {
  positionId: number;
  forfeit: boolean;
  penalty: number;
}) => {
  const { isCastPage } = useCJoli();
  return (
    <span className="flex min-w-0 flex-wrap items-center">
      <TeamName positionId={positionId} hideFavorite={isCastPage} />
      {forfeit && (
        <Chip variant="primary" color="danger" className="mx-2">
          <Trans i18nKey="match.forfeit">Forfeit</Trans>
        </Chip>
      )}
      <PenaltyBadge penalty={penalty} />
    </span>
  );
};

export default TeamCell;
