import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";
import type { Ranking } from "../../cjoli.client/src/models";
import { rankingQuery, simulationQuery } from "./api";
import { isMatchDay } from "./matches";
import { useLiveRanking } from "./useLiveRanking";
import { useSimulation } from "./useSimulation";

// if the live connection is blocked
const refetchInterval = ({ state }: { state: { data?: Ranking } }) =>
  !!state.data && isMatchDay(state.data.tourney) && 30000;

// the ranking of a tourney, updated while its screen is the one displayed
export const useRanking = (uid: string, isAlwaysReal = false) => {
  const isFocused = useIsFocused();
  const { isOn, tries = {} } = useSimulation(uid);
  const isSimulated = isOn && !isAlwaysReal;
  const real = useQuery({
    ...rankingQuery(uid),
    enabled: !isSimulated,
    subscribed: isFocused,
    refetchInterval,
  });
  const simulated = useQuery({
    ...simulationQuery(uid, tries),
    enabled: isSimulated,
    subscribed: isFocused,
    refetchInterval,
    // the page stays while a tried score is calculated
    placeholderData: (previous) => previous ?? real.data,
  });
  const query = isSimulated ? simulated : real;
  useLiveRanking(uid, query.refetch, isFocused);
  return query;
};
