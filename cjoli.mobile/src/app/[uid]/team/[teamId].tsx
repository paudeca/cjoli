import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import FavoriteButton from "../../../FavoriteButton";
import { getTeamMatches } from "../../../matches";
import { MatchCard } from "../../../MatchList";
import {
  createGetTeamById,
  getFinalRanks,
  getTeamStats,
} from "../../../ranking";
import RankingPage, { type RankingViewProps } from "../../../RankingPage";
import Tabs from "../../../Tabs";
import TeamName from "../../../TeamName";
import { useTheme } from "../../../ThemeContext";

interface TeamViewProps extends RankingViewProps {
  teamId: number;
}

const TeamStats = ({ ranking, teamId }: TeamViewProps) => {
  const [period, setPeriod] = useState<"tourney" | "season" | "allTime">(
    "tourney",
  );
  const { card } = useTheme();
  const { tourney, scores } = ranking;
  const score = {
    tourney: scores.scoreTeams,
    season: scores.scoreTeamsSeason,
    allTime: scores.scoreTeamsAllTime,
  }[period]?.[teamId];
  return (
    <>
      <Tabs
        tabs={[
          { id: "tourney", label: "Ce tournoi" },
          { id: "season", label: "Saison" },
          { id: "allTime", label: "Toutes les saisons" },
        ]}
        selected={period}
        onSelect={setPeriod}
      />
      <View style={[styles.card, card]}>
        {!score?.game ? (
          <Text style={styles.empty}>Aucun match joué.</Text>
        ) : (
          <>
            {period == "tourney" && (
              <View accessible style={styles.stat}>
                <Text style={styles.info}>Points</Text>
                <Text style={styles.value}>{score.total}</Text>
              </View>
            )}
            {getTeamStats(tourney, score).map(
              ({ key, info, value, ratio, rank }) => (
                <View key={key} accessible style={styles.stat}>
                  <View style={{ flex: 1 }}>
                    <Text>{info}</Text>
                    {!!ratio && <Text style={styles.ratio}>{ratio}</Text>}
                  </View>
                  <Text style={styles.rank}>{rank}</Text>
                  <Text style={styles.value}>{value}</Text>
                </View>
              ),
            )}
          </>
        )}
      </View>
    </>
  );
};

const TeamView = (props: TeamViewProps) => {
  const { ranking, getTeam, myTeamId, saveMyTeam, teamId } = props;
  const { card, onPrimary } = useTheme();
  const { tourney } = ranking;
  const team = createGetTeamById(ranking, myTeamId)(teamId);
  if (!team) {
    return (
      <View style={styles.card}>
        <Text>Équipe introuvable.</Text>
      </View>
    );
  }
  const rank = getFinalRanks(ranking).find(
    ({ positionId }) => getTeam(positionId).id == teamId,
  )?.order;
  const squads = tourney.phases.flatMap((phase) => phase.squads);
  const matches = getTeamMatches(tourney, teamId, getTeam);
  const days = matches.map((m) => dayjs(m.time).format("dddd D MMMM"));
  const title = [styles.title, { color: onPrimary }];
  return (
    <>
      <View style={[styles.card, styles.header, card]}>
        <View style={{ flex: 1 }}>
          <TeamName team={team} hideStar />
          {!!rank && (
            <Text style={styles.position}>
              Classement final : {rank == 1 ? "1er" : `${rank}e`}
            </Text>
          )}
        </View>
        <FavoriteButton team={team} saveMyTeam={saveMyTeam} />
      </View>
      <Text accessibilityRole="header" style={title}>
        Statistiques
      </Text>
      <TeamStats {...props} />
      <Text accessibilityRole="header" style={title}>
        Matchs
      </Text>
      {matches.length == 0 && (
        <Text style={{ color: onPrimary }}>Aucun match.</Text>
      )}
      {matches.map((match, i) => (
        <View key={`${match.isEvent}-${match.id}`} style={{ gap: 8 }}>
          {days[i] != days[i - 1] && (
            <Text style={{ color: onPrimary, fontWeight: "600" }}>
              {days[i]}
            </Text>
          )}
          <MatchCard
            match={match}
            squadName={squads.find((s) => s.id == match.squadId)?.name}
            getTeam={getTeam}
          />
        </View>
      ))}
    </>
  );
};

const TeamScreen = () => {
  const { uid, teamId } = useLocalSearchParams<{
    uid: string;
    teamId: string;
  }>();
  return (
    <RankingPage uid={uid} title="Fiche équipe">
      {(props) => <TeamView {...props} teamId={Number(teamId)} />}
    </RankingPage>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold" },
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  header: { flexDirection: "row", alignItems: "center" },
  position: { color: "#4b5563", marginTop: 6 },
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    gap: 8,
    minHeight: 44,
    paddingVertical: 4,
  },
  info: { flex: 1 },
  ratio: { color: "#4b5563", fontSize: 12 },
  rank: { color: "#4b5563" },
  value: { fontSize: 18, fontWeight: "bold", minWidth: 44, textAlign: "right" },
});

export default TeamScreen;
