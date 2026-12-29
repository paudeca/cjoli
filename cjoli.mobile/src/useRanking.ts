import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";
import { rankingQuery } from "./api";
import { isMatchDay } from "./matches";
import { useLiveRanking } from "./useLiveRanking";

// the ranking of a tourney, updated while its screen is the one displayed
export const useRanking = (uid: string) => {
  const isFocused = useIsFocused();
  const query = useQuery({
    ...rankingQuery(uid),
    subscribed: isFocused,
    // if the live connection is blocked
    refetchInterval: ({ state }) =>
      !!state.data && isMatchDay(state.data.tourney) && 30000,
  });
  useLiveRanking(uid, query.refetch, isFocused);
  return query;
};
