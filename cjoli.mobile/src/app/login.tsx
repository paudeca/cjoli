import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { t } from "../i18n";
import MainButton from "../MainButton";
import PlayerCodes from "../PlayerCodes";
import {
  connect,
  disconnect,
  HttpError,
  usePlayer,
  userQuery,
  type Player,
} from "../player";
import { isAnyAdmin } from "../scoring";
import { useKeyboardScroll } from "../useKeyboardScroll";

const LoginForm = () => {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async () => {
    setIsRunning(true);
    setError(undefined);
    try {
      // the form disappears here
      await connect(login, password);
    } catch (e) {
      setError(
        // the answer of the server to a wrong password
        e instanceof HttpError && e.status == 500
          ? t("wrongLogin")
          : t("checkConnection"),
      );
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.help}>{t("loginHelp")}</Text>
      <Text style={styles.label}>{t("login")}</Text>
      <TextInput
        accessibilityLabel={t("login")}
        style={styles.input}
        value={login}
        onChangeText={setLogin}
        autoCapitalize="none"
        autoComplete="username"
        autoCorrect={false}
      />
      <Text style={styles.label}>{t("password")}</Text>
      <TextInput
        accessibilityLabel={t("password")}
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        autoCorrect={false}
        secureTextEntry
      />
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      <MainButton
        label={isRunning ? t("wait") : t("signIn")}
        isDisabled={isRunning || !login.trim() || !password}
        onPress={submit}
      />
    </View>
  );
};

const Account = ({ player }: { player: Player }) => {
  const { data: user } = useQuery(userQuery(player.id));
  return (
    <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          {player.login}
        </Text>
        {user && (
          <Text>{isAnyAdmin(user) ? t("adminHelp") : t("cannotScore")}</Text>
        )}
        {!!player.code && (
          <Text style={styles.help}>
            {t("noteCode", { code: player.code })}
          </Text>
        )}
        <MainButton label={t("signOut")} isOutline onPress={disconnect} />
      </View>
      {user?.role == "ADMIN" && <PlayerCodes />}
    </>
  );
};

// also the player of the forecasts: one account at a time on the phone
const LoginScreen = () => {
  const player = usePlayer();
  const { space, ...keyboardScroll } = useKeyboardScroll();
  return (
    <>
      <Stack.Screen options={{ title: t("organizer") }} />
      <ScrollView
        {...keyboardScroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: 16,
          padding: 16,
          paddingBottom: 16 + space,
        }}
      >
        {player ? <Account player={player} /> : <LoginForm />}
      </ScrollView>
    </>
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
});

export default LoginScreen;
