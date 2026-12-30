import { useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import { Linking, Pressable, StyleSheet, Text } from "react-native";
import { latestVersionQuery, SITE } from "./api";
import { t } from "./i18n";

// the app does not come from the Play Store: Android does not update it
const UpdateNotice = () => {
  const { data: latest } = useQuery(latestVersionQuery);
  if (!latest || latest == Constants.expoConfig?.version) return null;
  return (
    <Pressable
      accessibilityRole="link"
      style={styles.notice}
      onPress={() => Linking.openURL(`${SITE}/app`)}
    >
      <Text style={styles.text}>{t("newVersion")}</Text>
      <Text style={styles.link}>{t("download")}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  notice: {
    alignItems: "center",
    backgroundColor: "#fef3c7",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: 16,
  },
  text: { color: "#1f2937", fontSize: 16 },
  link: { color: "#952721", fontSize: 16, fontWeight: "bold" },
});

export default UpdateNotice;
