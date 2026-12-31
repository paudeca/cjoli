import { StyleSheet, Text, View } from "react-native";
import type { Score, Tourney } from "../../cjoli.client/src/models";
import { AverageBar, Strengths } from "./Average";
import { t } from "./i18n";
import { COMPACT_STATS, getTeamStats } from "./ranking";
import { useTheme } from "./ThemeContext";

interface StatsCardProps {
  tourney?: Tourney;
  score?: Score;
  // all the teams together
  all?: Score;
  // the points and the penalties are only known in a tourney
  hasPoints?: boolean;
}

const StatsCard = ({ tourney, score, all, hasPoints }: StatsCardProps) => {
  const { card } = useTheme();
  const stats = score ? getTeamStats(tourney, score) : [];
  const averages = all ? getTeamStats(tourney, all) : [];
  // played, wins, draws and losses first
  const tiles = stats.filter((s) => COMPACT_STATS.includes(s.key));
  const rows = stats.filter(
    (s) =>
      !COMPACT_STATS.includes(s.key) &&
      // only known in the tourney
      (s.key != "penalty" || hasPoints),
  );
  return (
    <View style={[styles.card, card]}>
      {!score?.game ? (
        <Text style={styles.empty}>{t("noMatchPlayed")}</Text>
      ) : (
        <>
          <Strengths score={score} all={all} />
          <View style={styles.tiles}>
            {tiles.map(({ key, info, value, ratio }) => (
              <View key={key} accessible style={styles.tile}>
                <Text style={styles.tileValue}>{value}</Text>
                <Text style={styles.tileInfo}>{info}</Text>
                {!!ratio && <Text style={styles.ratio}>{ratio}</Text>}
              </View>
            ))}
          </View>
          {hasPoints && (
            <View accessible style={styles.stat}>
              <Text style={{ flex: 1 }}>{t("points")}</Text>
              <Text style={styles.value}>{score.total}</Text>
            </View>
          )}
          {rows.map(({ key, info, value, ratio, rank }) => (
            <View key={key} accessible style={styles.stat}>
              <View style={{ flex: 1 }}>
                <Text>{info}</Text>
                <AverageBar statKey={key} score={score} all={all} />
                {!!ratio && (
                  <Text style={styles.ratio}>
                    {ratio}
                    {!!all?.game &&
                      key != "goalDiff" &&
                      ` · ${t("average")} : ${averages.find((a) => a.key == key)?.ratio}`}
                  </Text>
                )}
              </View>
              <Text style={styles.rank}>{rank}</Text>
              <Text style={styles.value}>{value}</Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
  tiles: { flexDirection: "row", gap: 6, marginBottom: 8 },
  tile: {
    alignItems: "center",
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    flex: 1,
    paddingHorizontal: 2,
    paddingVertical: 8,
  },
  tileValue: { fontSize: 24, fontWeight: "bold" },
  tileInfo: { color: "#4b5563", fontSize: 12, textAlign: "center" },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    gap: 8,
    minHeight: 44,
    paddingVertical: 4,
  },
  ratio: { color: "#4b5563", fontSize: 12 },
  rank: { color: "#4b5563" },
  value: { fontSize: 18, fontWeight: "bold", minWidth: 44, textAlign: "right" },
});

export default StatsCard;
