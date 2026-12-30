import { Stack } from "expo-router";
import { useMemo, type ReactNode } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Ranking } from "../../cjoli.client/src/models";
import QueryStatus from "./QueryStatus";
import { createGetTeam, type GetTeam } from "./ranking";
import StaleNotice from "./StaleNotice";
import TourneyTheme from "./TourneyTheme";
import { useKeyboardScroll } from "./useKeyboardScroll";
import { useMyTeam } from "./useMyTeam";
import { useRanking } from "./useRanking";
import { useRefresh } from "./useRefresh";

export interface RankingViewProps {
  ranking: Ranking;
  getTeam: GetTeam;
  myTeamId?: number;
  saveMyTeam: (teamId?: number) => void;
}

interface RankingPageProps {
  uid: string;
  // the name of the tourney by default
  title?: string;
  children: (props: RankingViewProps) => ReactNode;
}

const RankingScroll = ({
  ranking,
  refetch,
  children,
}: Pick<RankingPageProps, "children"> & {
  ranking: Ranking;
  refetch: () => Promise<unknown>;
}) => {
  const insets = useSafeAreaInsets();
  const refreshControl = useRefresh(refetch);
  const keyboardScroll = useKeyboardScroll();
  const { myTeamId, saveMyTeam } = useMyTeam(ranking.tourney);
  const getTeam = useMemo(
    () => createGetTeam(ranking, myTeamId),
    [ranking, myTeamId],
  );
  return (
    <TourneyTheme tourney={ranking.tourney} myTeamId={myTeamId}>
      <ScrollView
        {...keyboardScroll}
        refreshControl={refreshControl}
        // the button works at the first tap, with the keyboard open
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: 16,
          padding: 16,
          paddingBottom: insets.bottom + 16,
        }}
      >
        {children({ ranking, getTeam, myTeamId, saveMyTeam })}
      </ScrollView>
    </TourneyTheme>
  );
};

// a screen about a tourney, once its ranking is loaded
const RankingPage = ({ uid, title, children }: RankingPageProps) => {
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } =
    useRanking(uid);
  return (
    <>
      <Stack.Screen options={{ title: title ?? data?.tourney.name ?? "" }} />
      {data && <StaleNotice {...{ isError, isFetching, dataUpdatedAt }} />}
      {data ? (
        <RankingScroll ranking={data} refetch={refetch}>
          {children}
        </RankingScroll>
      ) : (
        <QueryStatus isPending={isPending} onRetry={refetch} />
      )}
    </>
  );
};

export default RankingPage;
