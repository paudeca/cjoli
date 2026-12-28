import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { Match, Squad } from "../../cjoli.client/src/models";
import { getRounds, type GetTeam } from "./ranking";
import ScoreBadge from "./ScoreBadge";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";

const BracketMatch = ({ match, getTeam }: { match: Match; getTeam: GetTeam }) => (
  <View style={[styles.card, useTheme().card]}>
    {!!match.name && <Text style={styles.name}>{match.name}</Text>}
    {[true, false].map((isA) => (
      <View key={String(isA)} style={styles.team}>
        <TeamName team={getTeam(isA ? match.positionIdA : match.positionIdB)} />
        {match.done && <ScoreBadge match={match} isA={isA} />}
      </View>
    ))}
  </View>
);

// the next round is reached with a horizontal swipe
const Bracket = ({ squad, getTeam }: { squad: Squad; getTeam: GetTeam }) => {
  const { width } = useWindowDimensions();
  const { onPrimary } = useTheme();
  const rounds = getRounds(squad);
  const roundWidth = rounds.length > 1 ? width * 0.85 : width - 32;
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={[styles.title, { color: onPrimary }]}>
        {squad.name}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={roundWidth + 12}
        decelerationRate="fast"
        style={{ marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}
      >
        {rounds.map((matches, i) => (
          <View key={i} style={[styles.round, { width: roundWidth }]}>
            {matches.map((match) => (
              <BracketMatch key={match.id} match={match} getTeam={getTeam} />
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold" },
  round: { justifyContent: "space-around", gap: 12 },
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  name: { fontWeight: "bold" },
  team: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
});

export default Bracket;
