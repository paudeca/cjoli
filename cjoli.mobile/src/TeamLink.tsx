import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { TeamInfo } from "./ranking";
import { useTheme } from "./ThemeContext";

// the arrow to the page of a team, like on the web
const TeamLink = ({ team }: { team: TeamInfo }) => {
  const { secondary, onSecondary } = useTheme();
  const router = useRouter();
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const teamId = team.id;
  // a position without a known team has no page
  if (!teamId) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Fiche de ${team.name}`}
      style={styles.button}
      onPress={() =>
        router.push({ pathname: "/[uid]/team/[teamId]", params: { uid, teamId } })
      }
    >
      <View style={[styles.circle, { backgroundColor: secondary }]}>
        <Text style={[styles.arrow, { color: onSecondary }]}>›</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  circle: {
    alignItems: "center",
    borderRadius: 14,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  arrow: { fontSize: 22, fontWeight: "bold", lineHeight: 24 },
});

export default TeamLink;
