import { StyleSheet, Text } from "react-native";
import type { IMatch } from "../../cjoli.client/src/models";
import { getResult } from "./ranking";

// same colors as the web
export const RESULT_COLORS = {
  win: { backgroundColor: "#15803d", color: "white" },
  draw: { backgroundColor: "#f59e0b", color: "black" },
  loss: { backgroundColor: "#b91c1c", color: "white" },
};

const ScoreBadge = ({ match, isA }: { match: IMatch; isA: boolean }) => (
  <Text style={[styles.score, RESULT_COLORS[getResult(match, isA)]]}>
    {isA ? match.scoreA : match.scoreB}
  </Text>
);

const styles = StyleSheet.create({
  score: {
    borderRadius: 8,
    fontSize: 18,
    fontWeight: "bold",
    minWidth: 36,
    overflow: "hidden",
    paddingVertical: 2,
    textAlign: "center",
  },
});

export default ScoreBadge;
