import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { t } from "./i18n";
import { useTheme } from "./ThemeContext";

const ChatLink = ({ uid }: { uid: string }) => {
  const { card } = useTheme();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.card, card]}
      onPress={() => router.push({ pathname: "/[uid]/chat", params: { uid } })}
    >
      <Text style={styles.text}>🤖 {t("askAssistant")}</Text>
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
    padding: 12,
  },
  text: { flexShrink: 1, fontSize: 16, fontWeight: "600" },
});

export default ChatLink;
