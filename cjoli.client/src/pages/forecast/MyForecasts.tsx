import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import CJoliTabs from "../../components/CJoliTabs";
import Loading from "../../components/Loading";
import StarIcon from "../../components/StarIcon";
import { useCJoli } from "../../hooks/useCJoli";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import { Forecast } from "../../models/Forecast";
import * as forecastService from "../../services/forecastService";
import { useSaveError } from "../match/useSaveScore";
import ForecastRow from "./ForecastRow";
import { useForecasts } from "./useForecasts";

const MyForecasts = () => {
  const showError = useSaveError();
  const client = useQueryClient();
  const uid = useUid();
  const { queryKey, forecasts, isError, open, title } = useForecasts();
  const { findTeam } = useCJoli();
  const { userConfig } = useUser();
  const { t } = useTranslation();
  const [onlyMine, setOnlyMine] = useState(false);
  const mine = open.filter((m) =>
    [m.positionIdA, m.positionIdB].some(
      (positionId) => findTeam({ positionId })?.id == userConfig.favoriteTeamId,
    ),
  );
  const saved = new Map(forecasts?.map((f) => [f.matchId, f]));
  const list = onlyMine && mine.length > 0 ? mine : open;
  const days = list.reduce<Record<string, Match[]>>((acc, m) => {
    const day = dayjs(m.time).format("YYYY-MM-DD");
    return { ...acc, [day]: [...(acc[day] ?? []), m] };
  }, {});

  // without forecast: removed
  const update = async (
    matchId: number,
    request: Promise<void>,
    forecast?: Forecast,
  ) => {
    try {
      await request;
      client.setQueryData<Forecast[]>(queryKey, (list = []) => [
        ...list.filter((f) => f.matchId != matchId),
        ...(forecast ? [forecast] : []),
      ]);
      return true;
    } catch (error) {
      showError(error);
      return false;
    }
  };
  const save = (forecast: Forecast) =>
    update(
      forecast.matchId,
      forecastService.saveForecast(uid, forecast),
      forecast,
    );
  const remove = (matchId: number) =>
    update(matchId, forecastService.removeForecast(uid, matchId));

  if (isError) {
    return (
      <CJoliCard className="p-3">
        <Trans i18nKey="forecast.notLoaded">
          Your forecasts are not available, try again later
        </Trans>
      </CJoliCard>
    );
  }
  return (
    <Loading ready={!!forecasts || open.length == 0}>
      <CJoliCard className="p-3">
        <CJoliTitle>{title}</CJoliTitle>
        {open.length > 0 && (
          <p className="text-sm text-gray-600">
            {t(
              "forecast.allCount",
              "All the matches count: the more you fill in, the more points you can win",
            )}
          </p>
        )}
        {mine.length > 0 && (
          <div className="mt-3 rounded-full border border-separator [&>div]:mb-0">
            <CJoliTabs
              tabs={[
                { id: "all", label: t("match.all", "All matches") },
                {
                  id: "mine",
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <StarIcon />
                      {t("match.mine", "My team")}
                    </span>
                  ),
                },
              ]}
              active={onlyMine ? "mine" : "all"}
              onSelect={(id) => setOnlyMine(id == "mine")}
            />
          </div>
        )}
        {Object.entries(days).map(([day, list]) => (
          <section key={day} className="mt-3">
            <h3 className="rounded-lg bg-surface-secondary px-3 py-2 font-semibold first-letter:uppercase">
              {dayjs(day).format("dddd D MMMM")}
            </h3>
            <ul className="divide-y divide-separator">
              {list.map((match) => (
                <ForecastRow
                  key={match.id}
                  match={match}
                  saved={saved.get(match.id)}
                  onSave={save}
                  onRemove={remove}
                />
              ))}
            </ul>
          </section>
        ))}
      </CJoliCard>
    </Loading>
  );
};

export default MyForecasts;
