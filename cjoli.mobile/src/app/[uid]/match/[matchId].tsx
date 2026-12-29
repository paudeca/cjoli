import dayjs from "dayjs";
import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Match, Ranking } from "../../../../../cjoli.client/src/models";
import { MatchCard } from "../../../MatchList";
import { EVENT_ICONS, getEventDetails, getEventTitle } from "../../../matchSheet";
import QueryStatus from "../../../QueryStatus";
import { createGetTeam, type GetTeam } from "../../../ranking";
import StaleNotice from "../../../StaleNotice";
import { useTheme } from "../../../ThemeContext";
import TourneyTheme from "../../../TourneyTheme";
import { useMyTeam } from "../../../useMyTeam";
import { useRanking } from "../../../useRanking";
import { useRefresh } from "../../../useRefresh";

interface MatchSheetProps {
  ranking: Ranking;
  match: Match;
  getTeam: GetTeam;
}

const MatchSheet = ({ ranking: { tourney }, match, getTeam }: MatchSheetProps) => {
  const { card, onPrimary } = useTheme();
  const events = match.matchEvents ?? [];
  return (
    <>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: onPrimary }]}
      >
        {dayjs(match.time).format("dddd D MMMM")}
        {match.done && " · Score final"}
      </Text>
      <MatchCard
        match={match}
        squadName={
          tourney.phases
            .flatMap((phase) => phase.squads)
            .find((squad) => squad.id == match.squadId)?.name
        }
        getTeam={getTeam}
        isOpen
      />
      <View style={[styles.card, card]}>
        <Text accessibilityRole="header" style={styles.title}>
          Déroulé
        </Text>
        {events.length == 0 && (
          <Text style={styles.empty}>Rien de noté pour ce match.</Text>
        )}
        {events.map((event) => {
          const details = getEventDetails(tourney, match, event, getTeam);
          return (
            <View key={event.id} accessible style={styles.event}>
              <Text style={styles.minute}>{event.minute}'</Text>
              <Text importantForAccessibility="no">
                {EVENT_ICONS[event.type]}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.eventTitle}>
                  {getEventTitle(match, event, getTeam)}
                </Text>
                {!!details && <Text style={styles.details}>{details}</Text>}
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
};

const MatchView = ({
  ranking,
  matchId,
  refetch,
}: {
  ranking: Ranking;
  matchId: number;
  refetch: () => Promise<unknown>;
}) => {
  const insets = useSafeAreaInsets();
  const refreshControl = useRefresh(refetch);
  const { myTeamId } = useMyTeam(ranking.tourney);
  const getTeam = useMemo(
    () => createGetTeam(ranking, myTeamId),
    [ranking, myTeamId],
  );
  const match = ranking.tourney.phases
    .flatMap((phase) => phase.squads)
    .flatMap((squad) => squad.matches)
    .find((m) => m.id == matchId);
  return (
    <TourneyTheme tourney={ranking.tourney} myTeamId={myTeamId}>
      <ScrollView
        refreshControl={refreshControl}
        contentContainerStyle={{
          gap: 16,
          padding: 16,
          paddingBottom: insets.bottom + 16,
        }}
      >
        {match ? (
          <MatchSheet ranking={ranking} match={match} getTeam={getTeam} />
        ) : (
          <View style={styles.card}>
            <Text>Match introuvable.</Text>
          </View>
        )}
      </ScrollView>
    </TourneyTheme>
  );
};

const MatchScreen = () => {
  const { uid, matchId } = useLocalSearchParams<{
    uid: string;
    matchId: string;
  }>();
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } =
    useRanking(uid);
  return (
    <>
      <Stack.Screen options={{ title: "Feuille de match" }} />
      {data && <StaleNotice {...{ isError, isFetching, dataUpdatedAt }} />}
      {data ? (
        <MatchView ranking={data} matchId={Number(matchId)} refetch={refetch} />
      ) : (
        <QueryStatus isPending={isPending} onRetry={refetch} />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold" },
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
  event: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingVertical: 6,
  },
  minute: { fontWeight: "bold", minWidth: 32, textAlign: "right" },
  eventTitle: { fontWeight: "600" },
  details: { color: "#4b5563" },
});

export default MatchScreen;
