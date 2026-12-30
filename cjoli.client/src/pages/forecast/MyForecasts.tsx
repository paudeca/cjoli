import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import Loading from "../../components/Loading";
import { useCJoli } from "../../hooks/useCJoli";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import { Forecast } from "../../models/Forecast";
import * as forecastService from "../../services/forecastService";
import { useSaveError } from "../match/useSaveScore";
import ForecastRow from "./ForecastRow";
import { isOpen } from "./upcoming";

const MyForecasts = () => {
  const { matches, findTeam } = useCJoli();
  const { user } = useUser();
  const showError = useSaveError();
  const client = useQueryClient();
  const uid = useUid();
  const { t } = useTranslation();
  const queryKey = ["getForecasts", uid, user?.id];
  const { data: forecasts, isError } = useQuery({
    queryKey,
    queryFn: () => forecastService.getForecasts(uid),
  });
  const saved = new Map(forecasts?.map((f) => [f.matchId, f]));

  // the teams of the finals come later
  const open = matches.filter(
    (m) =>
      isOpen(m) &&
      findTeam({ positionId: m.positionIdA }) &&
      findTeam({ positionId: m.positionIdB }),
  );
  const count = open.filter((m) => !saved.has(m.id)).length;
  const days = open.reduce<Record<string, Match[]>>((acc, m) => {
    const day = dayjs(m.time).format("YYYY-MM-DD");
    return { ...acc, [day]: [...(acc[day] ?? []), m] };
  }, {});

  const save = async (forecast: Forecast) => {
    try {
      await forecastService.saveForecast(uid, forecast);
      client.setQueryData<Forecast[]>(queryKey, (list = []) => [
        ...list.filter((f) => f.matchId != forecast.matchId),
        forecast,
      ]);
    } catch (error) {
      showError(error);
    }
  };

  const getTitle = () => {
    if (open.length == 0) {
      return t("forecast.noMatch", "No match to guess for now");
    }
    return count
      ? t("forecast.toFill", {
          count,
          defaultValue_one: "{{count}} match to fill in",
          defaultValue_other: "{{count}} matches to fill in",
        })
      : t("forecast.allFilled", "All your forecasts are made");
  };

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
    <Loading ready={!!forecasts}>
      <CJoliCard className="p-3">
        <CJoliTitle>{getTitle()}</CJoliTitle>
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
