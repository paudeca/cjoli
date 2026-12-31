import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Phase, Squad } from "../../../cjoli.client/src/models";
import { simulationQuery } from "../api";
import AlertSettings from "../AlertSettings";
import Announcement from "../Announcement";
import Bracket from "../Bracket";
import ChatLink from "../ChatLink";
import FavoriteButton from "../FavoriteButton";
import ForecastLink from "../ForecastLink";
import GalleryLink from "../GalleryLink";
import { t } from "../i18n";
import MatchList from "../MatchList";
import { getCurrentPhase } from "../matches";
import NextMatch from "../NextMatch";
import {
  createGetTeamById,
  getAllSquads,
  getFinalRanks,
  getScores,
  getSquads,
  isShootout,
} from "../ranking";
import RankingPage, { type RankingViewProps } from "../RankingPage";
import RankTable from "../RankTable";
import Scorers from "../Scorers";
import ShareButton from "../ShareButton";
import ShareLinks from "../ShareLinks";
import { getMoves } from "../simulation";
import SimulationCard from "../SimulationCard";
import Tabs from "../Tabs";
import TeamLink from "../TeamLink";
import TeamPath from "../TeamPath";
import { useTheme } from "../ThemeContext";
import ToDoCard from "../ToDoCard";
import { useSimulation } from "../useSimulation";

const MEDALS = ["🏆", "🥈", "🥉"];

type RankingProps = Omit<RankingViewProps, "myTeamId">;

const FinalRanking = ({
  ranking,
  getTeam,
  myTeamId,
  saveMyTeam,
}: RankingViewProps) => {
  const { card } = useTheme();
  const { isOn } = useSimulation(ranking.tourney.uid);
  const [showAll, setShowAll] = useState(false);
  const ranks = getFinalRanks(ranking, dayjs(), isOn);
  // simulated, only the first places and mine
  const visible = ranks.filter(
    ({ order, positionId }) =>
      !isOn || showAll || order <= 3 || getTeam(positionId).isMine,
  );
  // before the first place is won, it would only push down the matches
  if (!ranks.some((rank) => rank.positionId)) return null;
  const squads = getAllSquads(ranking.tourney);
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.cardTitle}>
        {t(isOn ? "expectedRanking" : "finalRanking")}
      </Text>
      {visible.map(({ id, order, positionId, name, match, isFinal }) => {
        if (!positionId) {
          const squad = squads.find((s) => s.id == match?.squadId);
          const label = isFinal ? t("final") : match?.name || squad?.name;
          return (
            <View key={id} style={styles.rank}>
              <Text style={styles.order}>{order}</Text>
              <Text style={styles.next}>
                {match
                  ? `${label} · ${dayjs(match.time).format("ddd LT")}`
                  : (name ?? "-")}
              </Text>
            </View>
          );
        }
        const team = getTeam(positionId, name);
        const isWinner = order == 1;
        return (
          <View key={id}>
            <View style={styles.rank}>
              <Text style={[styles.order, isWinner && styles.cup]}>
                {MEDALS[order - 1] ?? order}
              </Text>
              <TeamLink team={team} isBig={isWinner} />
              <FavoriteButton team={team} saveMyTeam={saveMyTeam} />
            </View>
            {isWinner && match && isShootout(match) && (
              <Text style={styles.note}>{t("shootoutWinner")}</Text>
            )}
          </View>
        );
      })}
      {isOn && ranks.length > 3 && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showAll }}
          style={styles.all}
          onPress={() => setShowAll(!showAll)}
        >
          <Text style={styles.allLabel}>
            {t("showAll")}
            {showAll ? "  ▴" : "  ▾"}
          </Text>
        </Pressable>
      )}
      {isOn && myTeamId && (
        <TeamPath ranking={ranking} teamId={myTeamId} getTeam={getTeam} />
      )}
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
  const { count } = useSimulation(tourney.uid);
  // to compare with the tried scores
  const { data: base } = useQuery({
    ...simulationQuery(tourney.uid, {}),
    enabled: count > 0,
  });
  const getScoresAndMoves = (squad?: Squad) => {
    const scores = getScores(ranking, phase, squad);
    return {
      scores,
      moves:
        base && count > 0
          ? getMoves([ranking, scores], [base, getScores(base, phase, squad)])
          : undefined,
    };
  };

  return (
    <>
      {canGroup && (
        <Tabs
          tabs={[
            { id: "squad", label: t("bySquad") },
            { id: "phase", label: t("wholePhase") },
          ]}
          selected={mode}
          onSelect={setMode}
        />
      )}
      {canGroup && mode == "phase" ? (
        <RankTable
          title={phase.name}
          tourney={tourney}
          squads={squads}
          {...getScoresAndMoves()}
          getTeam={getTeam}
          saveMyTeam={saveMyTeam}
        />
      ) : (
        squads.map((squad) =>
          squad.type == "Bracket" ? (
            <Bracket
              key={squad.id}
              tourney={tourney}
              squad={squad}
              getTeam={getTeam}
            />
          ) : (
            <RankTable
              key={squad.id}
              title={squad.name}
              tourney={tourney}
              squads={[squad]}
              {...getScoresAndMoves(squad)}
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
  getTeam,
  myTeamId,
  saveMyTeam,
}: RankingViewProps) => {
  const [phaseId, setPhaseId] = useState<number>();
  const { onPrimary } = useTheme();
  const getTeamById = useMemo(
    () => createGetTeamById(ranking, myTeamId),
    [ranking, myTeamId],
  );
  const { phases, name, uid } = ranking.tourney;
  const phase =
    phases.find((p) => p.id == phaseId) ?? getCurrentPhase(ranking.tourney);

  if (!phase) {
    return (
      <Text style={[styles.message, { color: onPrimary }]}>
        {t("notConfigured")}
      </Text>
    );
  }

  const isOver = dayjs(ranking.tourney.endTime).isBefore(dayjs(), "day");
  return (
    <>
      <ShareButton text={name} path={uid} />
      {!isOver && <Announcement tourney={ranking.tourney} />}
      <ToDoCard ranking={ranking} getTeam={getTeam} />
      {myTeamId && <NextMatch tourney={ranking.tourney} getTeam={getTeam} />}
      {myTeamId && !isOver && <AlertSettings />}
      <ForecastLink ranking={ranking} />
      <FinalRanking
        ranking={ranking}
        getTeam={getTeam}
        myTeamId={myTeamId}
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
        style={[styles.title, { color: onPrimary }]}
      >
        {t("matches")}
      </Text>
      <MatchList
        phase={phase}
        hasMyTeam={!!myTeamId}
        getTeam={getTeam}
        getTeamById={getTeamById}
      />
      <Scorers ranking={ranking} getTeam={getTeam} />
      <GalleryLink uid={uid} />
      <ChatLink uid={uid} />
      <ShareLinks ranking={ranking} />
      <SimulationCard tourney={ranking.tourney} />
    </>
  );
};

const TourneyScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  return (
    <RankingPage uid={uid}>{(props) => <TourneyView {...props} />}</RankingPage>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  cardTitle: { fontSize: 18, fontWeight: "bold" },
  rank: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: 8 },
  order: { width: 32, fontSize: 16, textAlign: "center" },
  cup: { fontSize: 24 },
  next: { color: "#4b5563", flex: 1 },
  note: { color: "#4b5563", marginLeft: 40, marginTop: -4, paddingBottom: 4 },
  all: { alignItems: "center", justifyContent: "center", minHeight: 48 },
  allLabel: { fontWeight: "bold" },
  title: { fontSize: 18, fontWeight: "bold" },
  message: { fontSize: 16, padding: 16, textAlign: "center" },
});

export default TourneyScreen;
