import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import MainButton from "../MainButton";
import {
  connect,
  disconnect,
  HttpError,
  usePlayer,
  userQuery,
  type Player,
} from "../player";
import { isAnyAdmin } from "../scoring";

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
          ? "Identifiant ou mot de passe incorrect"
          : "Vérifiez la connexion et réessayez",
      );
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.help}>
        Avec votre compte du site, pour saisir les matchs et valider les photos
      </Text>
      <Text style={styles.label}>Identifiant</Text>
      <TextInput
        accessibilityLabel="Identifiant"
        style={styles.input}
        value={login}
        onChangeText={setLogin}
        autoCapitalize="none"
        autoComplete="username"
        autoCorrect={false}
      />
      <Text style={styles.label}>Mot de passe</Text>
      <TextInput
        accessibilityLabel="Mot de passe"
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
        label={isRunning ? "Un instant…" : "Se connecter"}
        isDisabled={isRunning || !login.trim() || !password}
        onPress={submit}
      />
    </View>
  );
};

const Account = ({ player }: { player: Player }) => {
  const { data: user } = useQuery(userQuery(player.id));
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {player.login}
      </Text>
      {user && (
        <Text>
          {isAnyAdmin(user)
            ? "Ouvrez un match de votre tournoi pour saisir son score ou sa feuille, ou ses photos pour les valider."
            : "Ce compte ne peut pas saisir les scores."}
        </Text>
      )}
      {!!player.code && (
        <Text style={styles.help}>
          Avant de vous déconnecter, notez votre code des pronostics :{" "}
          {player.code}
        </Text>
      )}
      <MainButton label="Déconnexion" isOutline onPress={disconnect} />
    </View>
  );
};

// also the player of the forecasts: one account at a time on the phone
const LoginScreen = () => {
  const player = usePlayer();
  return (
    <>
      <Stack.Screen options={{ title: "Espace organisateur" }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16 }}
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
