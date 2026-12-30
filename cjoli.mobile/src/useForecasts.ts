import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import type { Ranking } from "../../cjoli.client/src/models";
import { getReminders } from "./forecasts";
import { getForecasts, usePlayer } from "./player";
import { setReminders } from "./push";

export const getForecastsKey = (uid: string, playerId?: number) => [
  uid,
  "forecasts",
  playerId,
];

// my forecasts, and the reminders of those which are missing
export const useForecasts = (ranking: Ranking) => {
  const player = usePlayer();
  const { uid } = ranking.tourney;
  const query = useQuery({
    queryKey: getForecastsKey(uid, player?.id),
    queryFn: () => getForecasts(uid),
    enabled: !!player,
  });
  // as text: the ranking is a new object at each update
  const reminders =
    player && query.data
      ? JSON.stringify(getReminders(ranking, query.data))
      : undefined;
  useEffect(() => {
    if (reminders) setReminders(uid, JSON.parse(reminders));
  }, [uid, reminders]);
  return query;
};
