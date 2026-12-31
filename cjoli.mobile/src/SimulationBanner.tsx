import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "./i18n";
import { useSimulation } from "./useSimulation";

// on all the pages of the tourney: nobody must believe the invented scores
const SimulationBanner = ({ uid }: { uid: string }) => {
  const { isOn, count, start, stop } = useSimulation(uid);
  if (!isOn) return null;
  return (
    <View style={styles.banner}>
      <View style={styles.line}>
        <Text accessibilityLiveRegion="polite" style={styles.text}>
          {t("simulationBanner")}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("stopSimulation")}
          style={styles.button}
          onPress={stop}
        >
          <Text style={styles.label}>{t("stop")}</Text>
        </Pressable>
      </View>
      {count > 0 && (
        <View style={styles.line}>
          <Text style={styles.text}>{t("changedScores", { count })}</Text>
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={start}
          >
            <Text style={styles.label}>{t("resetScores")}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { backgroundColor: "#fcd34d", paddingHorizontal: 16 },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
  text: { flex: 1, fontWeight: "600" },
  button: { justifyContent: "center", minHeight: 48 },
  label: { fontWeight: "bold", textDecorationLine: "underline" },
});

export default SimulationBanner;
