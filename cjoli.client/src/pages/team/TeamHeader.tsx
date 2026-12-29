import dayjs from "dayjs";
import { Trans, useTranslation } from "react-i18next";
import { FavoriteButton } from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { usePlace } from "../../hooks/usePlace";
import { Team } from "../../models";

const TeamHeader = ({ team }: { team: Team }) => {
  const { tourney, ranking, getTeamRank, getTeamLogo, getTeamName } =
    useCJoli();
  const { t } = useTranslation();
  const getPlaceName = usePlace();
  const logo = getTeamLogo(team);
  const place = tourney && getTeamRank(team)?.order;
  const score = tourney && ranking?.scores.scoreTeams[team.id];
  return (
    <div className="flex items-center gap-4 border-b border-separator p-4">
      {logo && (
        <img
          src={logo}
          alt=""
          className="size-20 shrink-0 object-contain md:size-24"
        />
      )}
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-semibold break-words text-team-title">
          {getTeamName(team)}
        </h2>
        {!!place && (
          <div className="font-semibold">
            {t("team.place", {
              rank: getPlaceName(place),
              // a team registered may not play
              total: tourney.ranks.length,
              defaultValue: "{{rank}} of {{total}}",
            })}
          </div>
        )}
        {!!score?.game && (
          <div className="text-gray-600">
            {[
              t("team.win", { count: score.win }),
              t("team.draw", { count: score.neutral }),
              t("team.loss", { count: score.loss }),
            ].join(", ")}
          </div>
        )}
        {tourney?.config.hasYoungest && team.youngest && (
          <div className="text-gray-600">
            <Trans i18nKey="team.youngest">Youngest</Trans> :{" "}
            {dayjs(team.youngest).format("L")}
          </div>
        )}
      </div>
      <FavoriteButton team={team} />
    </div>
  );
};

export default TeamHeader;
