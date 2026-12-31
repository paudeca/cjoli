import { StyleSheet, Text, View } from "react-native";
import type { Score } from "../../cjoli.client/src/models";
import { getAverage, getStrengths } from "./averages";
import { formatDecimal, t } from "./i18n";
import { RESULT_COLORS } from "./ScoreBadge";

interface AverageProps {
  score: Score;
  // all the teams together
  all?: Score;
}

// the mark is the average. The text under it says the same to the screen readers
export const AverageBar = ({
  statKey,
  score,
  all,
}: AverageProps & { statKey: keyof Score }) => {
  const stat = getAverage(statKey, score, all);
  if (!stat) return null;
  const { backgroundColor } = RESULT_COLORS[stat.isBetter ? "win" : "draw"];
  return (
    <View style={styles.bar}>
      <View
        style={[
          styles.value,
          { backgroundColor, width: `${stat.value * 100}%` },
        ]}
      />
      <View style={[styles.mark, { left: `${stat.average * 100}%` }]} />
    </View>
  );
};

export const Strengths = ({ score, all }: AverageProps) => {
  const strengths = getStrengths(score, all);
  if (strengths.length == 0) return null;
  return (
    <View style={styles.strengths}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("strengths")}
      </Text>
      {strengths.map(({ key, factor }) => (
        <Text key={key} style={styles.strength}>
          {factor === undefined
            ? t("noGoalAgainst")
            : t(key == "attack" ? "strongAttack" : "strongDefence", {
                value: formatDecimal(factor.toFixed(1)),
              })}
        </Text>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: "#e5e7eb",
    borderRadius: 4,
    height: 8,
    marginVertical: 6,
  },
  value: { borderRadius: 4, height: 8 },
  mark: {
    backgroundColor: "black",
    height: 16,
    marginLeft: -1,
    position: "absolute",
    top: -4,
    width: 2,
  },
  strengths: { gap: 4, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: "bold" },
  strength: {
    backgroundColor: "#dcfce7",
    borderRadius: 8,
    color: "#14532d",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
