import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Phase } from "../../../cjoli.client/src/models";
import Bracket from "../Bracket";
import FavoriteButton from "../FavoriteButton";
import GalleryLink from "../GalleryLink";
import MatchList from "../MatchList";
import { getCurrentPhase } from "../matches";
import NextMatch from "../NextMatch";
import {
  createGetTeamById,
  getFinalRanks,
  getScores,
  getSquads,
} from "../ranking";
import RankingPage, { type RankingViewProps } from "../RankingPage";
import RankTable from "../RankTable";
import ShareButton from "../ShareButton";
import Tabs from "../Tabs";
import TeamLink from "../TeamLink";
import TeamName from "../TeamName";
import { useTheme } from "../ThemeContext";

const MEDALS = ["🥇", "🥈", "🥉"];

type RankingProps = Omit<RankingViewProps, "myTeamId">;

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
            <TeamLink team={team} />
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
  const phase = phases.find((p) => p.id == phaseId) ?? getCurrentPhase(ranking.tourney);

  if (!phase) {
    return (
      <Text style={[styles.message, { color: onPrimary }]}>
        Tournoi non configuré.
      </Text>
    );
  }

  return (
    <>
      <ShareButton text={name} path={uid} />
      {myTeamId && <NextMatch tourney={ranking.tourney} getTeam={getTeam} />}
      <GalleryLink uid={uid} />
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
        Matchs
      </Text>
      <MatchList
        phase={phase}
        hasMyTeam={!!myTeamId}
        getTeam={getTeam}
        getTeamById={getTeamById}
      />
    </>
  );
};

const TourneyScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  return (
    <RankingPage uid={uid}>
      {(props) => <TourneyView {...props} />}
    </RankingPage>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  cardTitle: { fontSize: 18, fontWeight: "bold" },
  rank: { flexDirection: "row", alignItems: "center", minHeight: 40, gap: 8 },
  order: { width: 28, fontSize: 16, textAlign: "center" },
  title: { fontSize: 18, fontWeight: "bold" },
  message: { fontSize: 16, padding: 16, textAlign: "center" },
});

export default TourneyScreen;
