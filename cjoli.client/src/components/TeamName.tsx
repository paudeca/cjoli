/* eslint-disable complexity */
import { Star, StarFill } from "react-bootstrap-icons";
import { useCJoli } from "../hooks/useCJoli";
import { useUser } from "../hooks/useUser";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import useUid from "../hooks/useUid";
import { Team } from "../models";
import IconButton from "./IconButton";

export const FavoriteButton = ({ team }: { team: Team }) => {
  const { userConfig, saveFavoriteTeam } = useUser();
  const { t } = useTranslation();
  const isFavorite = userConfig.favoriteTeamId == team.id;
  return (
    <IconButton
      label={t("user.favorite", "Favorite team")}
      aria-pressed={isFavorite}
      className={isFavorite ? "text-team-title" : "text-gray-500"}
      onClick={() => saveFavoriteTeam(isFavorite ? 0 : team.id)}
    >
      {isFavorite ? <StarFill /> : <Star />}
    </IconButton>
  );
};

interface TeamNameProps {
  positionId?: number;
  teamId?: number;
  team?: Team;
  defaultName?: string;
  hideFavorite?: boolean;
  className?: string;
}

const TeamName = ({
  positionId,
  teamId,
  team,
  defaultName,
  hideFavorite,
  className = "",
}: TeamNameProps) => {
  const { getTeamInfo, getTeam, findTeam, isXl, getTeamLogo, getTeamName } =
    useCJoli();
  const { teamId: currentTeamId } = useParams();
  const uid = useUid();

  if (!team) {
    team = positionId
      ? findTeam({ positionId })
      : teamId
        ? getTeam(teamId)
        : undefined;
  }
  const fullname = positionId
    ? getTeamInfo(positionId, defaultName, false).name
    : team
      ? getTeamName(team)
      : defaultName;

  const isCurrentTeam =
    currentTeamId && team && team.id == parseInt(currentTeamId);
  const logoSize = isXl ? "size-[60px]" : "size-7";
  const logo = getTeamLogo(team);

  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-2 align-middle">
      {!hideFavorite && team && <FavoriteButton team={team} />}
      {logo && (
        <img
          src={logo}
          alt=""
          loading="lazy"
          className={`${logoSize} shrink-0 object-contain`}
        />
      )}
      <span
        className={`line-clamp-3 min-w-0 text-left break-words ${isXl ? "leading-tight" : ""} ${isCurrentTeam ? "font-semibold text-team-title" : ""} ${className}`}
      >
        {fullname}
      </span>
      {team?.datas?.logo && uid != "cholet2026" && (
        <img
          src={team.datas.logo}
          alt=""
          loading="lazy"
          className="size-7 shrink-0 object-contain"
        />
      )}
    </span>
  );
};

export default TeamName;
