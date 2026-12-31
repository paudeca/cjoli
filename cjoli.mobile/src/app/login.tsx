import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import AccountList from "../AccountList";
import { t } from "../i18n";
import MainButton from "../MainButton";
import PasswordForm from "../PasswordForm";
import {
  connect,
  createAccount,
  disconnect,
  HttpError,
  usePlayer,
  userQuery,
  type Player,
} from "../player";
import { isAnyAdmin } from "../scoring";
import TextField from "../TextField";
import { useKeyboardScroll } from "../useKeyboardScroll";

const getRegisterMessages = (): Record<number, string> => ({
  400: t("badName"),
  409: t("nameTaken"),
});

const LoginForm = () => {
  const [isNew, setIsNew] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async () => {
    setIsRunning(true);
    setError(undefined);
    try {
      // the form disappears here
      await (isNew ? createAccount : connect)(login, password);
    } catch (e) {
      setError(
        (e instanceof HttpError &&
          // 500: the answer of the server to a wrong password
          (isNew ? getRegisterMessages() : { 500: t("wrongLogin") })[
            e.status
          ]) ||
          t("checkConnection"),
      );
    } finally {
      setIsRunning(false);
    }
  };

  const isDifferent = isNew && !!confirmation && confirmation != password;
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {isNew ? t("createAccount") : t("signIn")}
      </Text>
      <Text style={styles.help}>
        {isNew ? t("accountHelp") : t("loginHelp")}
      </Text>
      <TextField
        label={t("login")}
        value={login}
        onChangeText={setLogin}
        maxLength={isNew ? 20 : undefined}
        autoComplete="username"
      />
      <TextField
        label={t("password")}
        value={password}
        onChangeText={setPassword}
        autoComplete={isNew ? "new-password" : "current-password"}
        secureTextEntry
      />
      {isNew && (
        <TextField
          label={t("confirmPassword")}
          value={confirmation}
          onChangeText={setConfirmation}
          autoComplete="new-password"
          secureTextEntry
        />
      )}
      {(isDifferent || !!error) && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {isDifferent ? t("passwordsDiffer") : error}
        </Text>
      )}
      <MainButton
        label={isRunning ? t("wait") : isNew ? t("createAccount") : t("signIn")}
        isDisabled={
          isRunning ||
          login.trim().length < (isNew ? 2 : 1) ||
          !password ||
          (isNew && confirmation != password)
        }
        onPress={submit}
      />
      <Pressable
        accessibilityRole="button"
        style={styles.link}
        onPress={() => {
          setIsNew(!isNew);
          setError(undefined);
        }}
      >
        <Text style={styles.linkText}>
          {isNew ? t("hasAccount") : t("createAccount")}
        </Text>
      </Pressable>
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
          <Text>{isAnyAdmin(user) ? t("adminHelp") : t("accountHelp")}</Text>
        )}
        {!!player.code && (
          <Text style={styles.help}>
            {t("noteCode", { code: player.code })}
          </Text>
        )}
        {!!user && user.role != "PLAYER" && <PasswordForm />}
        <MainButton label={t("signOut")} isOutline onPress={disconnect} />
      </View>
      {user?.role == "ADMIN" && <AccountList />}
    </>
  );
};

// also the player of the forecasts: one account at a time on the phone
const LoginScreen = () => {
  const player = usePlayer();
  const { space, ...keyboardScroll } = useKeyboardScroll();
  return (
    <>
      <Stack.Screen options={{ title: t("myAccount") }} />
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
  error: { color: "#b91c1c", fontWeight: "600" },
  link: { alignSelf: "flex-start", justifyContent: "center", minHeight: 48 },
  linkText: { fontWeight: "600", textDecorationLine: "underline" },
});

export default LoginScreen;
