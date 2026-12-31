import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import type { TeamPlayer } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { readList } from "./roster";

interface PlayerListFormProps {
  roster: TeamPlayer[];
  isRunning: boolean;
  onSave: (players: TeamPlayer[]) => void;
  onCancel: () => void;
}

// several new players at once
const PlayerListForm = ({
  roster,
  isRunning,
  onSave,
  onCancel,
}: PlayerListFormProps) => {
  const [text, setText] = useState("");
  const { added, known, ignored } = readList(text, roster);
  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("addPlayers")}
      </Text>
      <Text style={styles.help}>{t("onePerLine")}</Text>
      <TextInput
        accessibilityLabel={t("addPlayers")}
        style={styles.input}
        value={text}
        onChangeText={setText}
        multiline
        autoCorrect={false}
        placeholder={"7 Martin\n9 Dupont"}
        placeholderTextColor="#6b7280"
      />
      {known > 0 && <Text>{t("knownPlayers", { count: known })}</Text>}
      {ignored.length > 0 && (
        <Text style={styles.ignored}>
          {t("ignoredLines", { lines: ignored.join(", ") })}
        </Text>
      )}
      <MainButton
        label={isRunning ? t("wait") : t("addCount", { count: added.length })}
        isDisabled={isRunning || added.length == 0}
        onPress={() => onSave(added)}
      />
      <MainButton label={t("cancel")} isOutline onPress={onCancel} />
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  help: { color: "#4b5563" },
  input: {
    borderColor: "#9ca3af",
    borderRadius: 8,
    borderWidth: 1,
    color: "black",
    fontSize: 16,
    minHeight: 144,
    padding: 12,
    textAlignVertical: "top",
  },
  ignored: { color: "#b91c1c" },
});

export default PlayerListForm;
