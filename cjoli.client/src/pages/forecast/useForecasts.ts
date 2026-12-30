import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import * as forecastService from "../../services/forecastService";
import { isOpen } from "./upcoming";

// my forecasts, and the matches still open
export const useForecasts = () => {
  const { matches, findTeam } = useCJoli();
  const { user } = useUser();
  const uid = useUid();
  const { t } = useTranslation();
  // the teams of the finals come later
  const open = matches.filter(
    (m) =>
      isOpen(m) &&
      findTeam({ positionId: m.positionIdA }) &&
      findTeam({ positionId: m.positionIdB }),
  );
  const queryKey = ["getForecasts", uid, user?.id];
  const { data: forecasts, isError } = useQuery({
    queryKey,
    queryFn: () => forecastService.getForecasts(uid),
    enabled: !!user && open.length > 0,
  });
  const saved = new Set(forecasts?.map((f) => f.matchId));
  const toFill = open.filter((m) => !saved.has(m.id));

  const getTitle = () => {
    if (open.length == 0) {
      return t("forecast.noMatch", "No match to guess for now");
    }
    return toFill.length
      ? t("forecast.toFill", {
          count: toFill.length,
          defaultValue_one: "{{count}} match to fill in",
          defaultValue_other: "{{count}} matches to fill in",
        })
      : t("forecast.allFilled", "All your forecasts are made");
  };
  return { queryKey, forecasts, isError, open, toFill, title: getTitle() };
};
