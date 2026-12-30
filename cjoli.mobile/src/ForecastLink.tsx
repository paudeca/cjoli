import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { canPlay, countToFill, getOpenDays, getPlayers } from "./forecasts";
import { useTheme } from "./ThemeContext";
import { useForecasts } from "./useForecasts";

const ForecastLink = ({ ranking }: { ranking: Ranking }) => {
  const { card } = useTheme();
  const router = useRouter();
  const { data: forecasts } = useForecasts(ranking);
  if (!canPlay(ranking) && !getPlayers(ranking).some((p) => p.userId)) {
    return null;
  }
  const count = forecasts && countToFill(getOpenDays(ranking), forecasts);
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.card, card]}
      onPress={() =>
        router.push({
          pathname: "/[uid]/forecast",
          params: { uid: ranking.tourney.uid },
        })
      }
    >
      <Text style={styles.text}>
        🎯 Pronostics{count ? ` (${count} à remplir)` : ""}
      </Text>
      <Text style={styles.text}>›</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: 12,
  },
  text: { fontSize: 16, fontWeight: "600" },
});

export default ForecastLink;
