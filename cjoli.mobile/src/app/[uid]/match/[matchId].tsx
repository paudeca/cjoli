import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import type { Match, Ranking } from "../../../../../cjoli.client/src/models";
import { getShareText, getWinnerNote, isLiveMatch } from "../../../matches";
import { MatchCard } from "../../../MatchList";
import { EVENT_ICONS, getEventDetails, getEventTitle } from "../../../matchSheet";
import type { GetTeam } from "../../../ranking";
import RankingPage from "../../../RankingPage";
import ShareButton from "../../../ShareButton";
import { useTheme } from "../../../ThemeContext";

interface MatchSheetProps {
  ranking: Ranking;
  match: Match;
  getTeam: GetTeam;
}

const BeforeMatch = ({ match }: { match: Match }) => {
  const { card } = useTheme();
  const time = dayjs(match.time);
  // simulated from the history, only once both teams are known
  const estimate = match.teamIdA && match.teamIdB ? match.estimate : undefined;
  return (
    <View accessible style={[styles.card, card, styles.before]}>
      <Text style={styles.time}>{time.format("LT")}</Text>
      <Text style={styles.details}>{time.fromNow()}</Text>
      {estimate && (
        <Text style={styles.forecast}>
          Pronostic : {estimate.scoreA} – {estimate.scoreB}
        </Text>
      )}
    </View>
  );
};

const MatchSheet = ({ ranking: { tourney }, match, getTeam }: MatchSheetProps) => {
  const { card, onPrimary } = useTheme();
  const events = match.matchEvents ?? [];
  const winnerNote = getWinnerNote(match, getTeam);
  return (
    <>
      <ShareButton
        text={`${getShareText(match, getTeam)}\n${tourney.name}`}
        path={`${tourney.uid}/match/${match.id}`}
      />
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
      {!match.done && !isLiveMatch(match) && <BeforeMatch match={match} />}
      {!!winnerNote && (
        <Text style={[styles.winner, { color: onPrimary }]}>{winnerNote}</Text>
      )}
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

const MatchScreen = () => {
  const { uid, matchId } = useLocalSearchParams<{
    uid: string;
    matchId: string;
  }>();
  return (
    <RankingPage uid={uid} title="Feuille de match">
      {({ ranking, getTeam }) => {
        const match = ranking.tourney.phases
          .flatMap((phase) => phase.squads)
          .flatMap((squad) => squad.matches)
          .find((m) => m.id == Number(matchId));
        return match ? (
          <MatchSheet ranking={ranking} match={match} getTeam={getTeam} />
        ) : (
          <View style={styles.card}>
            <Text>Match introuvable.</Text>
          </View>
        );
      }}
    </RankingPage>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold" },
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  before: { alignItems: "center", gap: 4 },
  time: { fontSize: 32, fontWeight: "bold" },
  forecast: { color: "#4b5563", marginTop: 4 },
  winner: { fontWeight: "600", textAlign: "center" },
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
