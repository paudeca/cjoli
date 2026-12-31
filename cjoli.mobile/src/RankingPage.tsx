import { Stack } from "expo-router";
import { useEffect, useMemo, type ReactNode } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Ranking } from "../../cjoli.client/src/models";
import PageTitle from "./PageTitle";
import QueryStatus from "./QueryStatus";
import { createGetTeam, type GetTeam } from "./ranking";
import SimulationBanner from "./SimulationBanner";
import StaleNotice from "./StaleNotice";
import TourneyTheme from "./TourneyTheme";
import { useKeyboardScroll } from "./useKeyboardScroll";
import { useMyTeam } from "./useMyTeam";
import { useRanking } from "./useRanking";
import { useRefresh } from "./useRefresh";
import { useSimulation } from "./useSimulation";
import { useTourneyLogo } from "./useTourneyLogo";

export interface RankingViewProps {
  ranking: Ranking;
  getTeam: GetTeam;
  myTeamId?: number;
  saveMyTeam: (teamId?: number) => void;
}

interface RankingPageProps {
  uid: string;
  // the name of the tourney by default, with its logo
  title?: string;
  // it scrolls its own content
  isFixed?: boolean;
  // without the simulation
  isAlwaysReal?: boolean;
  children: (props: RankingViewProps) => ReactNode;
}

const RankingScroll = ({
  ranking,
  refetch,
  isFixed,
  children,
}: Pick<RankingPageProps, "children" | "isFixed"> & {
  ranking: Ranking;
  refetch: () => Promise<unknown>;
}) => {
  const insets = useSafeAreaInsets();
  const refreshControl = useRefresh(refetch);
  const { space, ...keyboardScroll } = useKeyboardScroll();
  const { ref } = keyboardScroll;
  const { isOn } = useSimulation(ranking.tourney.uid);
  useEffect(() => {
    // started at the bottom of the page: its results are at the top
    if (isOn) ref.current?.scrollTo({ y: 0 });
  }, [isOn, ref]);
  const { myTeamId, saveMyTeam } = useMyTeam(ranking.tourney);
  const getTeam = useMemo(
    () => createGetTeam(ranking, myTeamId),
    [ranking, myTeamId],
  );
  const content = children({ ranking, getTeam, myTeamId, saveMyTeam });
  return (
    <TourneyTheme tourney={ranking.tourney} myTeamId={myTeamId}>
      {isFixed ? (
        content
      ) : (
        <ScrollView
          {...keyboardScroll}
          refreshControl={refreshControl}
          // the button works at the first tap, with the keyboard open
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: 16,
            padding: 16,
            paddingBottom: insets.bottom + 16 + space,
          }}
        >
          {content}
        </ScrollView>
      )}
    </TourneyTheme>
  );
};

// a screen about a tourney, once its ranking is loaded
const RankingPage = ({
  uid,
  title,
  isFixed,
  isAlwaysReal,
  children,
}: RankingPageProps) => {
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } =
    useRanking(uid, isAlwaysReal);
  const logo = useTourneyLogo(data?.tourney);
  return (
    <>
      <Stack.Screen
        options={{
          title: title ?? data?.tourney.name ?? "",
          headerTitle: (props) => (
            <PageTitle {...props} logo={title ? undefined : logo} />
          ),
        }}
      />
      {!isAlwaysReal && <SimulationBanner uid={uid} />}
      {data && <StaleNotice {...{ isError, isFetching, dataUpdatedAt }} />}
      {data ? (
        <RankingScroll ranking={data} refetch={refetch} isFixed={isFixed}>
          {children}
        </RankingScroll>
      ) : (
        <QueryStatus isPending={isPending} onRetry={refetch} />
      )}
    </>
  );
};

export default RankingPage;
