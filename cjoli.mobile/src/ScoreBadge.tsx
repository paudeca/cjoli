import { StyleSheet, Text } from "react-native";
import type { IMatch } from "../../cjoli.client/src/models";
import { getResult } from "./ranking";

const COLORS = { win: "#15803d", draw: "#b45309", loss: "#b91c1c" };

const ScoreBadge = ({ match, isA }: { match: IMatch; isA: boolean }) => (
  <Text
    style={[styles.score, { backgroundColor: COLORS[getResult(match, isA)] }]}
  >
    {isA ? match.scoreA : match.scoreB}
  </Text>
);

const styles = StyleSheet.create({
  score: {
    borderRadius: 8,
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    minWidth: 36,
    overflow: "hidden",
    paddingVertical: 2,
    textAlign: "center",
  },
});

export default ScoreBadge;
