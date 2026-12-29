import { Chip } from "@heroui/react";
import TeamName from "../../../components/TeamName";
import { Trans } from "react-i18next";
import PenaltyBadge from "../../../components/PenaltyBadge";
import { useCJoli } from "../../../hooks/useCJoli";
import { useUser } from "../../../hooks/useUser";

const TeamCell = ({
  positionId,
  forfeit,
  penalty,
}: {
  positionId: number;
  forfeit: boolean;
  penalty: number;
}) => {
  const { findTeam, isCastPage } = useCJoli();
  const { userConfig } = useUser();
  const teamId = findTeam({ positionId })?.id;
  const isMine =
    !isCastPage && !!teamId && teamId == userConfig.favoriteTeamId;
  return (
    <span className="flex min-w-0 flex-wrap items-center">
      <TeamName
        positionId={positionId}
        hideFavorite
        className={isMine ? "font-semibold text-team-title" : ""}
      />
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
