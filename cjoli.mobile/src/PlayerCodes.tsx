import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Share, StyleSheet, Text, View } from "react-native";
import type { User } from "../../cjoli.client/src/models";
import { Field } from "./EventForm";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { call } from "./player";

const MAX_PLAYERS = 5;

const PlayerCode = ({ id, login }: User) => {
  const [code, setCode] = useState<string>();
  const [isRunning, setIsRunning] = useState(false);
  const renew = async () => {
    setIsRunning(true);
    try {
      // plain text
      setCode(await call(`setting/users/${id}/code`, {}));
    } catch {
      Alert.alert(t("notSavedRetry"));
    } finally {
      setIsRunning(false);
    }
  };
  return (
    <View style={styles.line}>
      <View style={styles.text}>
        <Text style={styles.login}>{login}</Text>
        {!!code && (
          <Text accessibilityLiveRegion="polite" style={styles.code}>
            {code}
          </Text>
        )}
      </View>
      {code ? (
        <MainButton
          label={t("share")}
          onPress={() =>
            Share.share({ message: t("newCodeOf", { login, code }) })
          }
        />
      ) : (
        <MainButton
          label={isRunning ? t("wait") : t("newCode")}
          accessibilityLabel={`${t("newCode")} : ${login}`}
          isOutline
          isDisabled={isRunning}
          onPress={() =>
            Alert.alert(`${t("newCode")} : ${login}`, t("newCodeHelp"), [
              { text: t("cancel"), style: "cancel" },
              { text: t("newCode"), onPress: renew },
            ])
          }
        />
      )}
    </View>
  );
};

// for the main admin: a player of the forecasts who lost the code
const PlayerCodes = () => {
  const [text, setText] = useState("");
  const search = text.trim().toLowerCase();
  // not kept on the phone
  const { data, isError } = useQuery({
    queryKey: ["users"],
    queryFn: async (): Promise<User[]> => JSON.parse(await call("user/list")),
    enabled: search.length > 1,
  });
  const players = data
    ?.filter(
      ({ role, login }) =>
        role == "PLAYER" && login.toLowerCase().includes(search),
    )
    .sort((a, b) => a.login.localeCompare(b.login));
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("lostCode")}
      </Text>
      <Field label={t("searchPlayer")} value={text} onChange={setText} />
      {search.length > 1 && (
        <>
          {isError && <Text>{t("checkConnection")}</Text>}
          {players?.length == 0 && <Text>{t("noPlayerFound")}</Text>}
          {players
            ?.slice(0, MAX_PLAYERS)
            .map((player) => <PlayerCode key={player.id} {...player} />)}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  line: { alignItems: "center", flexDirection: "row", gap: 8, minHeight: 56 },
  text: { flex: 1 },
  login: { fontWeight: "600" },
  code: { fontSize: 24, fontWeight: "bold", letterSpacing: 4 },
});

export default PlayerCodes;
