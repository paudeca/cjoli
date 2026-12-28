import { useQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Phase, Ranking } from "../../../cjoli.client/src/models";
import { getRanking } from "../api";
import Bracket from "../Bracket";
import { isMatchDay } from "../matches";
import MatchList from "../MatchList";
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
import { useRefresh } from "../useRefresh";

const MEDALS = ["🥇", "🥈", "🥉"];

const FinalRanking = ({
  ranking,
  getTeam,
}: {
  ranking: Ranking;
  getTeam: GetTeam;
}) => {
  const ranks = getFinalRanks(ranking);
  if (ranks.length == 0) return null;
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.cardTitle}>
        Classement final
      </Text>
      {ranks.map(({ id, order, positionId, name }) => (
        <View key={id} style={styles.rank}>
          <Text style={styles.order}>{MEDALS[order - 1] ?? order}</Text>
          <TeamName team={getTeam(positionId, name)} />
        </View>
      ))}
    </View>
  );
};

const PhaseRanking = ({
  ranking,
  phase,
  getTeam,
}: {
  ranking: Ranking;
  phase: Phase;
  getTeam: GetTeam;
}) => {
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
  const [view, setView] = useState<"ranking" | "matches">("ranking");
  const [phaseId, setPhaseId] = useState<number>();
  const getTeam = useMemo(() => createGetTeam(ranking), [ranking]);
  const getTeamById = useMemo(() => createGetTeamById(ranking), [ranking]);
  const { phases } = ranking.tourney;
  const phase = phases.find((p) => p.id == phaseId) ?? phases[0];

  if (!phase) {
    return <Text style={styles.message}>Tournoi non configuré.</Text>;
  }

  return (
    <ScrollView
      refreshControl={refreshControl}
      contentContainerStyle={{
        gap: 16,
        padding: 16,
        paddingBottom: insets.bottom + 16,
      }}
    >
      <Tabs
        tabs={[
          { id: "ranking", label: "Classement" },
          { id: "matches", label: "Matchs" },
        ]}
        selected={view}
        onSelect={setView}
      />
      {view == "ranking" && (
        <FinalRanking ranking={ranking} getTeam={getTeam} />
      )}
      <Tabs
        tabs={phases.map((p) => ({ id: p.id, label: p.name }))}
        selected={phase.id}
        onSelect={setPhaseId}
      />
      {view == "ranking" ? (
        <PhaseRanking ranking={ranking} phase={phase} getTeam={getTeam} />
      ) : (
        <MatchList phase={phase} getTeam={getTeam} getTeamById={getTeamById} />
      )}
    </ScrollView>
  );
};

const TourneyScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const { data, isPending, isError, dataUpdatedAt, refetch } = useQuery({
    queryKey: ["ranking", uid],
    queryFn: () => getRanking(uid),
    refetchInterval: ({ state }) =>
      !!state.data && isMatchDay(state.data.tourney) && 30000,
  });

  return (
    <>
      <Stack.Screen options={{ title: data?.tourney.name ?? "" }} />
      {data && isError && <StaleNotice updatedAt={dataUpdatedAt} />}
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
  message: { color: "white", fontSize: 16, padding: 16, textAlign: "center" },
});

export default TourneyScreen;
