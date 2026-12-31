import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import type { Tourney } from "../../cjoli.client/src/models";
import { rankingQuery } from "./api";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { call, getPath } from "./player";
import { useTheme } from "./ThemeContext";
import { useRights } from "./useScoring";

// same limit on the server
const MAX_LENGTH = 200;

// the message of the organizer to everybody
const Announcement = ({ tourney }: { tourney: Tourney }) => {
  const { uid, announcement, announcementTime } = tourney;
  const { card } = useTheme();
  const { isAdmin } = useRights(tourney);
  const client = useQueryClient();
  // undefined: not written now
  const [text, setText] = useState<string>();
  const [isRunning, setIsRunning] = useState(false);
  if (!announcement && !isAdmin) return null;

  const save = async (value: string) => {
    setIsRunning(true);
    try {
      await call(`${getPath(uid)}/announcement`, { text: value });
      setText(undefined);
      await client.invalidateQueries({ queryKey: rankingQuery(uid).queryKey });
    } catch {
      Alert.alert(t("notSaved"), t("checkConnection"));
    } finally {
      setIsRunning(false);
    }
  };
  // sent to all the phones: never by a single tap
  const confirm = (value: string) =>
    Alert.alert(
      t(value ? "sendAnnouncement" : "removeAnnouncement"),
      value || announcement,
      [
        { text: t("cancel"), style: "cancel" },
        {
          text: t(value ? "send" : "remove"),
          style: value ? "default" : "destructive",
          onPress: () => save(value),
        },
      ],
    );

  if (text !== undefined) {
    return (
      <View style={[styles.card, card]}>
        <Text accessibilityRole="header" style={styles.title}>
          📣 {t("announcement")}
        </Text>
        <TextInput
          accessibilityLabel={t("announcement")}
          style={styles.input}
          value={text}
          onChangeText={setText}
          maxLength={MAX_LENGTH}
          multiline
          autoFocus
        />
        <Text style={styles.help}>
          {text.length} / {MAX_LENGTH} · {t("announcementHelp")}
        </Text>
        <MainButton
          label={isRunning ? t("wait") : t("send")}
          isDisabled={isRunning || !text.trim()}
          onPress={() => confirm(text.trim())}
        />
        <MainButton
          label={t("cancel")}
          isOutline
          onPress={() => setText(undefined)}
        />
      </View>
    );
  }
  return (
    <View style={[styles.card, card]}>
      {!!announcement && (
        <View accessible>
          <Text style={styles.title}>📣 {announcement}</Text>
          <Text style={styles.help}>
            {t("announcement")} ·{" "}
            {dayjs(announcementTime).format(t("updateTimeFormat"))}
          </Text>
        </View>
      )}
      {isAdmin && (
        <View style={styles.buttons}>
          <View style={styles.button}>
            <MainButton
              label={announcement ? t("edit") : `📣 ${t("writeAnnouncement")}`}
              isOutline
              isDisabled={isRunning}
              onPress={() => setText(announcement ?? "")}
            />
          </View>
          {!!announcement && (
            <View style={styles.button}>
              <MainButton
                label={t("remove")}
                isOutline
                isDisabled={isRunning}
                onPress={() => confirm("")}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  title: { fontSize: 16, fontWeight: "600" },
  help: { color: "#4b5563" },
  input: {
    borderColor: "#9ca3af",
    borderRadius: 8,
    borderWidth: 1,
    color: "black",
    fontSize: 16,
    minHeight: 96,
    padding: 12,
    textAlignVertical: "top",
  },
  buttons: { flexDirection: "row", gap: 8 },
  button: { flex: 1 },
});

export default Announcement;
