import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import type { MatchForecast } from "../../cjoli.client/src/models/Forecast";
import { getOpinions, isOpen } from "./forecasts";
import { t } from "./i18n";
import { getMatchForecasts, usePlayer } from "./player";
import type { GetTeam } from "./ranking";
import { useTheme } from "./ThemeContext";

interface MatchForecastsProps {
  uid: string;
  match: Match;
  getTeam: GetTeam;
}

// what the players saw, and the points they won
const MatchForecasts = ({ uid, match, getTeam }: MatchForecastsProps) => {
  const { card } = useTheme();
  const player = usePlayer();
  const [showAll, setShowAll] = useState(false);
  const { id, done, scoreA, scoreB } = match;
  const { data: forecasts = [] } = useQuery({
    // the points follow the score
    queryKey: [uid, "matchForecasts", id, done, scoreA, scoreB],
    queryFn: () => getMatchForecasts(uid, id),
    enabled: !isOpen(match),
  });
  if (forecasts.length == 0) return null;
  const mine = forecasts.find((f) => f.userId == player?.id);

  const renderLine = (forecast: MatchForecast, label: string) => (
    <View key={forecast.userId} style={styles.line}>
      <Text style={styles.name}>{label}</Text>
      <Text style={styles.bold}>
        {forecast.scoreA} – {forecast.scoreB}
      </Text>
      {done && (
        <Text
          accessibilityLabel={t("point", { count: forecast.betScore })}
          style={styles.points}
        >
          +{forecast.betScore}
        </Text>
      )}
    </View>
  );
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("forecasts")}
      </Text>
      {mine && (
        <View style={styles.mine}>{renderLine(mine, t("yourForecast"))}</View>
      )}
      {getOpinions(
        forecasts,
        getTeam(match.positionIdA).name,
        getTeam(match.positionIdB).name,
      ).map((opinion, i) => (
        <Text key={opinion} style={i ? styles.other : styles.bold}>
          {opinion}
        </Text>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showAll }}
        style={styles.all}
        onPress={() => setShowAll(!showAll)}
      >
        <Text style={styles.bold}>
          {t("countForecasts", { count: forecasts.length })}
          {showAll ? "  ▴" : "  ▾"}
        </Text>
      </Pressable>
      {showAll && forecasts.map((f) => renderLine(f, f.login))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 4, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  mine: { backgroundColor: "#fef3c7", borderRadius: 8, paddingHorizontal: 8 },
  line: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 40,
  },
  name: { flex: 1 },
  bold: { fontWeight: "bold" },
  other: { color: "#4b5563" },
  points: { fontWeight: "bold", textAlign: "right", width: 36 },
  all: { alignItems: "center", justifyContent: "center", minHeight: 48 },
});

export default MatchForecasts;
