import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "./i18n";
import { REMINDERS } from "./myTeams";
import Tabs from "./Tabs";
import { useTheme } from "./ThemeContext";
import { saveAlerts, useAlerts } from "./useMyTeam";

// the notifications of the followed teams, chosen on each phone
const AlertSettings = () => {
  const { card } = useTheme();
  const alerts = useAlerts();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={[styles.card, card]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.line}
        onPress={() => setIsOpen(!isOpen)}
      >
        <Text style={styles.title}>🔔 {t("alerts")}</Text>
        <Text>{isOpen ? "▴" : "▾"}</Text>
      </Pressable>
      {isOpen && (
        <>
          <Text style={styles.label}>{t("reminder")}</Text>
          <Tabs
            tabs={REMINDERS.map((minutes) => ({
              id: minutes,
              label: minutes ? `${minutes} min` : t("no"),
            }))}
            selected={alerts.reminder}
            onSelect={(reminder) => saveAlerts({ ...alerts, reminder })}
          />
          <Text style={styles.label}>{t("goalAlerts")}</Text>
          <Tabs
            tabs={[
              { id: "no", label: t("no") },
              { id: "yes", label: t("yes") },
            ]}
            selected={alerts.goals ? "yes" : "no"}
            onSelect={(id) => saveAlerts({ ...alerts, goals: id == "yes" })}
          />
          <Text style={styles.help}>{t("alertsHelp")}</Text>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  line: { alignItems: "center", flexDirection: "row", gap: 8, minHeight: 48 },
  title: { flex: 1, fontSize: 16, fontWeight: "600" },
  label: { fontWeight: "600" },
  help: { color: "#4b5563" },
});

export default AlertSettings;
