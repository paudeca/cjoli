import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { connect, createPlayer, HttpError, saveTeam } from "./player";
import TeamPicker from "./TeamPicker";
import { useTheme } from "./ThemeContext";

const getMessages = (): Record<number, string> => ({
  400: t("badName"),
  // the answer of the server to a wrong code
  500: t("wrongCode"),
  409: t("nameTaken"),
});

// a pseudonym and a team, or the code of a player who comes back
const JoinForm = ({
  ranking,
  myTeamId,
}: {
  ranking: Ranking;
  myTeamId?: number;
}) => {
  const { card } = useTheme();
  const client = useQueryClient();
  const { id, uid } = ranking.tourney;
  const [hasCode, setHasCode] = useState(false);
  const [login, setLogin] = useState("");
  const [code, setCode] = useState("");
  const [chosenId, setChosenId] = useState<number>();
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string>();
  const teamId = chosenId ?? myTeamId;

  const play = async () => {
    setIsRunning(true);
    setError(undefined);
    try {
      if (hasCode) {
        await connect(login, code);
      } else {
        // the form disappears here
        await createPlayer(login);
        // after a failure, the team is chosen again on the next screen
        await saveTeam(uid, id, teamId!);
        await client.invalidateQueries({ queryKey: ["user"] });
      }
    } catch (e) {
      setError(
        (e instanceof HttpError && getMessages()[e.status]) ||
          t("checkConnection"),
      );
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {hasCode ? t("comeBack") : t("join")}
      </Text>
      {!hasCode && <Text style={styles.help}>{t("joinHelp")}</Text>}
      <Text style={styles.label}>{t("nickname")}</Text>
      <TextInput
        accessibilityLabel={t("nickname")}
        style={styles.input}
        value={login}
        onChangeText={setLogin}
        maxLength={hasCode ? undefined : 20}
        autoCorrect={false}
      />
      <Text style={styles.label}>
        {hasCode ? t("codeOrPassword") : t("yourTeam")}
      </Text>
      {hasCode ? (
        <TextInput
          accessibilityLabel={t("codeOrPassword")}
          style={styles.input}
          value={code}
          onChangeText={setCode}
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : (
        <TeamPicker ranking={ranking} teamId={teamId} onSelect={setChosenId} />
      )}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      <MainButton
        label={isRunning ? t("wait") : t("play")}
        isDisabled={
          isRunning ||
          login.trim().length < 2 ||
          (hasCode ? !code.trim() : !teamId)
        }
        onPress={play}
      />
      <Pressable
        accessibilityRole="button"
        style={styles.link}
        onPress={() => {
          setHasCode(!hasCode);
          setError(undefined);
        }}
      >
        <Text style={styles.linkText}>
          {hasCode ? t("newPlayer") : t("hasCode")}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  help: { color: "#4b5563" },
  label: { fontWeight: "600" },
  input: {
    borderColor: "#9ca3af",
    borderRadius: 8,
    borderWidth: 1,
    color: "black",
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  error: { color: "#b91c1c", fontWeight: "600" },
  link: { alignSelf: "flex-start", justifyContent: "center", minHeight: 48 },
  linkText: { fontWeight: "600", textDecorationLine: "underline" },
});

export default JoinForm;
