import { useQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Phase, Ranking } from "../../../cjoli.client/src/models";
import { rankingQuery } from "../api";
import Bracket from "../Bracket";
import FavoriteButton from "../FavoriteButton";
import { isMatchDay } from "../matches";
import MatchList from "../MatchList";
import NextMatch from "../NextMatch";
import QueryStatus from "../QueryStatus";
import {
  createGetTeam,
  createGetTeamById,
  getFinalRanks,
  getScores,
  getSquads,
  type GetTeam,
} from "../ranking";
import RankTable from "../RankTable";
import StaleNotice from "../StaleNotice";
import Tabs from "../Tabs";
import TeamName from "../TeamName";
import { getTheme } from "../theme";
import { ThemeContext, useTheme } from "../ThemeContext";
import { useLiveRanking } from "../useLiveRanking";
import { useMyTeam } from "../useMyTeam";
import { useRefresh } from "../useRefresh";

const MEDALS = ["🥇", "🥈", "🥉"];

interface RankingProps {
  ranking: Ranking;
  getTeam: GetTeam;
  saveMyTeam: (teamId?: number) => void;
}

const FinalRanking = ({ ranking, getTeam, saveMyTeam }: RankingProps) => {
  const { card } = useTheme();
  const ranks = getFinalRanks(ranking);
  if (ranks.length == 0) return null;
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.cardTitle}>
        Classement final
      </Text>
      {ranks.map(({ id, order, positionId, name }) => {
        const team = getTeam(positionId, name);
        return (
          <View key={id} style={styles.rank}>
            <Text style={styles.order}>{MEDALS[order - 1] ?? order}</Text>
            <TeamName team={team} hideStar />
            <FavoriteButton team={team} saveMyTeam={saveMyTeam} />
          </View>
        );
      })}
    </View>
  );
};

const PhaseRanking = ({
  ranking,
  phase,
  getTeam,
  saveMyTeam,
}: RankingProps & { phase: Phase }) => {
  const [mode, setMode] = useState<"squad" | "phase">("squad");
  const { tourney } = ranking;
  const squads = getSquads(phase);
  const canGroup =
    squads.length > 1 && !squads.some((s) => s.type == "Bracket");

  return (
    <>
      {canGroup && (
        <Tabs
          tabs={[
            { id: "squad", label: "Par groupe" },
            { id: "phase", label: "Toute la phase" },
          ]}
          selected={mode}
          onSelect={setMode}
        />
      )}
      {canGroup && mode == "phase" ? (
        <RankTable
          title={phase.name}
          tourney={tourney}
          scores={getScores(ranking, phase)}
          getTeam={getTeam}
          saveMyTeam={saveMyTeam}
        />
      ) : (
        squads.map((squad) =>
          squad.type == "Bracket" ? (
            <Bracket key={squad.id} squad={squad} getTeam={getTeam} />
          ) : (
            <RankTable
              key={squad.id}
              title={squad.name}
              tourney={tourney}
              scores={getScores(ranking, phase, squad)}
              getTeam={getTeam}
              saveMyTeam={saveMyTeam}
            />
          ),
        )
      )}
    </>
  );
};

const TourneyView = ({
  ranking,
  refetch,
}: {
  ranking: Ranking;
  refetch: () => Promise<unknown>;
}) => {
  const insets = useSafeAreaInsets();
  const refreshControl = useRefresh(refetch);
  const [phaseId, setPhaseId] = useState<number>();
  const { myTeamId, saveMyTeam } = useMyTeam(ranking.tourney);
  const getTeam = useMemo(
    () => createGetTeam(ranking, myTeamId),
    [ranking, myTeamId],
  );
  const getTeamById = useMemo(
    () => createGetTeamById(ranking, myTeamId),
    [ranking, myTeamId],
  );
  const { phases, teams } = ranking.tourney;
  const theme = useMemo(
    () => getTheme(teams.find((team) => team.id == myTeamId)),
    [teams, myTeamId],
  );
  const phase = phases.find((p) => p.id == phaseId) ?? phases[0];

  if (!phase) {
    return <Text style={styles.message}>Tournoi non configuré.</Text>;
  }

  return (
    <ThemeContext.Provider value={theme}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: theme.primary },
          headerTintColor: theme.onPrimary,
          contentStyle: { backgroundColor: theme.primary },
        }}
      />
      <StatusBar style={theme.onPrimary == "white" ? "light" : "dark"} />
      <ScrollView
        refreshControl={refreshControl}
        contentContainerStyle={{
          gap: 16,
          padding: 16,
          paddingBottom: insets.bottom + 16,
        }}
      >
        {myTeamId && <NextMatch tourney={ranking.tourney} getTeam={getTeam} />}
        <FinalRanking
          ranking={ranking}
          getTeam={getTeam}
          saveMyTeam={saveMyTeam}
        />
        <Tabs
          tabs={phases.map((p) => ({ id: p.id, label: p.name }))}
          selected={phase.id}
          onSelect={setPhaseId}
        />
        <PhaseRanking
          ranking={ranking}
          phase={phase}
          getTeam={getTeam}
          saveMyTeam={saveMyTeam}
        />
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: theme.onPrimary }]}
        >
          Matchs
        </Text>
        <MatchList
          phase={phase}
          hasMyTeam={!!myTeamId}
          getTeam={getTeam}
          getTeamById={getTeamById}
        />
      </ScrollView>
    </ThemeContext.Provider>
  );
};

const TourneyScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } =
    useQuery({
      ...rankingQuery(uid),
      // if the live connection is blocked
      refetchInterval: ({ state }) =>
        !!state.data && isMatchDay(state.data.tourney) && 30000,
    });
  useLiveRanking(uid, refetch);

  return (
    <>
      <Stack.Screen options={{ title: data?.tourney.name ?? "" }} />
      {data && <StaleNotice {...{ isError, isFetching, dataUpdatedAt }} />}
      {data ? (
        <TourneyView ranking={data} refetch={refetch} />
      ) : (
        <QueryStatus isPending={isPending} onRetry={refetch} />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  cardTitle: { fontSize: 18, fontWeight: "bold" },
  rank: { flexDirection: "row", alignItems: "center", minHeight: 40, gap: 8 },
  order: { width: 28, fontSize: 16, textAlign: "center" },
  title: { fontSize: 18, fontWeight: "bold" },
  message: { color: "white", fontSize: 16, padding: 16, textAlign: "center" },
});

export default TourneyScreen;
