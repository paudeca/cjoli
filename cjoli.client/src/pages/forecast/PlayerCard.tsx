import { useQuery } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import TeamSelect from "../../components/TeamSelect";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import * as forecastService from "../../services/forecastService";

// who plays, for which team, and the code to keep
const PlayerCard = () => {
  const { tourney } = useCJoli();
  const { user, userConfig, saveFavoriteTeam } = useUser();
  const { t } = useTranslation();
  const { data: code } = useQuery({
    queryKey: ["getCode", user?.id],
    queryFn: forecastService.getCode,
  });
  return (
    <CJoliCard className="mb-3 flex flex-col gap-2 overflow-visible p-3">
      <CJoliTitle className="break-all">{user?.login}</CJoliTitle>
      <TeamSelect
        teams={tourney?.teams ?? []}
        value={userConfig.favoriteTeamId}
        onChangeTeam={(team) => saveFavoriteTeam(team?.id)}
        placeholder={t("team.choose", "Choose your team")}
        label={t("forecast.team", "Your team")}
        isClearable={false}
      />
      {code && (
        <p className="text-sm text-gray-600">
          <Trans i18nKey="forecast.code">Your code</Trans>{" "}
          <b className="text-lg tracking-widest text-black">{code}</b>
          <br />
          <Trans i18nKey="forecast.codeHelp">
            Keep it: with your nickname, it gives your points back on another
            phone
          </Trans>
        </p>
      )}
    </CJoliCard>
  );
};

export default PlayerCard;
