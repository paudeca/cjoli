import { StyleSheet, Text } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import { useSimulation } from "./useSimulation";

// whether the score of a match is invented
export const useIsSimulated = (uid: string, match: Match) =>
  useSimulation(uid).isOn && !match.done && !!match.estimate;

// dashed and without the colors of a result: not a real score
const SimulatedScore = ({ match, isA }: { match: Match; isA: boolean }) => {
  const score = isA ? match.estimate?.scoreA : match.estimate?.scoreB;
  return (
    <Text
      accessibilityLabel={`${t("simulated")} : ${score}`}
      style={styles.score}
    >
      {score}
    </Text>
  );
};

const styles = StyleSheet.create({
  score: {
    borderColor: "#92400e",
    borderRadius: 8,
    borderStyle: "dashed",
    borderWidth: 1,
    color: "#92400e",
    fontSize: 18,
    minWidth: 36,
    paddingVertical: 1,
    textAlign: "center",
  },
});

export default SimulatedScore;
