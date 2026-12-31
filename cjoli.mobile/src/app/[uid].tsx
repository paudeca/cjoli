import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Phase } from "../../../cjoli.client/src/models";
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
import Tabs from "../Tabs";
import TeamLink from "../TeamLink";
import { useTheme } from "../ThemeContext";

const MEDALS = ["🏆", "🥈", "🥉"];

type RankingProps = Omit<RankingViewProps, "myTeamId">;

const FinalRanking = ({ ranking, getTeam, saveMyTeam }: RankingProps) => {
  const { card } = useTheme();
  const ranks = getFinalRanks(ranking);
  // before the first place is won, it would only push down the matches
  if (!ranks.some((rank) => rank.positionId)) return null;
  const squads = getAllSquads(ranking.tourney);
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.cardTitle}>
        {t("finalRanking")}
      </Text>
      {ranks.map(({ id, order, positionId, name, match, isFinal }) => {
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
          scores={getScores(ranking, phase)}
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

  return (
    <>
      <ShareButton text={name} path={uid} />
      {myTeamId && <NextMatch tourney={ranking.tourney} getTeam={getTeam} />}
      <ForecastLink ranking={ranking} />
      <GalleryLink uid={uid} />
      <ChatLink uid={uid} />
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
  title: { fontSize: 18, fontWeight: "bold" },
  message: { fontSize: 16, padding: 16, textAlign: "center" },
});

export default TourneyScreen;
