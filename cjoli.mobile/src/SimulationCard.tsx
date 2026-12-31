import { StyleSheet, Switch, Text, View } from "react-native";
import type { Tourney } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import { getUpcomingMatches } from "./matches";
import { useTheme } from "./ThemeContext";
import { useSimulation } from "./useSimulation";

// starts the simulation, while there are matches to play
const SimulationCard = ({ tourney }: { tourney: Tourney }) => {
  const { card } = useTheme();
  const { isOn, start, stop } = useSimulation(tourney.uid);
  // a friendly match does not change the ranking
  if (!isOn && getUpcomingMatches(tourney).every((m) => m.isEvent)) return null;
  return (
    <View style={[styles.card, card]}>
      <View style={styles.texts}>
        <Text style={styles.title}>🎮 {t("simulation")}</Text>
        <Text style={styles.help}>{t("simulationHelp")}</Text>
      </View>
      <Switch
        accessibilityLabel={t("simulation")}
        value={isOn}
        onValueChange={isOn ? stop : start}
        trackColor={{ true: "#15803d" }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
    padding: 12,
  },
  texts: { flex: 1 },
  title: { fontSize: 16, fontWeight: "600" },
  help: { color: "#4b5563" },
});

export default SimulationCard;
