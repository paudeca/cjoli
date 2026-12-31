import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import type { Tourney, User } from "../../cjoli.client/src/models";
import { Field } from "./EventForm";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { call } from "./player";
import { getAdminIds } from "./scoring";
import { getManagedTourneys } from "./tourneys";

const MAX_ACCOUNTS = 5;

// a code for a player of the forecasts, else a temporary password
const NewCode = ({ id, login, role }: User) => {
  const [code, setCode] = useState<string>();
  const [isRunning, setIsRunning] = useState(false);
  const isPlayer = role == "PLAYER";
  const label = t(isPlayer ? "newCode" : "temporaryPassword");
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
  if (code) {
    return (
      <View style={styles.line}>
        <Text accessibilityLiveRegion="polite" style={styles.code}>
          {code}
        </Text>
        <MainButton
          label={t("share")}
          onPress={() =>
            Share.share({
              message: t(isPlayer ? "newCodeOf" : "temporaryPasswordOf", {
                login,
                code,
              }),
            })
          }
        />
      </View>
    );
  }
  return (
    <MainButton
      label={isRunning ? t("wait") : label}
      isOutline
      isDisabled={isRunning}
      onPress={() =>
        Alert.alert(
          `${label} : ${login}`,
          t(isPlayer ? "newCodeHelp" : "temporaryPasswordHelp"),
          [
            { text: t("cancel"), style: "cancel" },
            { text: label, onPress: renew },
          ],
        )
      }
    />
  );
};

const Rights = ({ user, tourneys }: { user: User; tourneys: Tourney[] }) => {
  const client = useQueryClient();
  const adminIds = getAdminIds(user);
  // the changes only, until they are saved
  const [changes, setChanges] = useState<Record<number, boolean>>({});
  const [isRunning, setIsRunning] = useState(false);
  const isOn = (id: number) => changes[id] ?? adminIds.includes(id);
  const managed = getManagedTourneys(tourneys, adminIds);
  const hasChange = managed.some(({ id }) => isOn(id) != adminIds.includes(id));
  const save = async () => {
    setIsRunning(true);
    try {
      // replaces all of them: also sends the ones which are not displayed
      const ids = [...new Set([...adminIds, ...managed.map(({ id }) => id)])];
      await call(`setting/user/${user.id}/admins`, ids.filter(isOn));
      await client.invalidateQueries({ queryKey: ["users"] });
      setChanges({});
    } catch {
      Alert.alert(t("notSavedRetry"));
    } finally {
      setIsRunning(false);
    }
  };
  if (managed.length == 0) return null;
  return (
    <>
      <Text style={styles.login}>{t("adminOf")}</Text>
      {managed.map(({ id, name }) => (
        <View key={id} style={styles.line}>
          <Text style={styles.text}>{name}</Text>
          <Switch
            accessibilityLabel={name}
            value={isOn(id)}
            onValueChange={(value) => setChanges({ ...changes, [id]: value })}
            trackColor={{ true: "#15803d" }}
          />
        </View>
      ))}
      <Text style={styles.help}>{t("rightsHelp")}</Text>
      <MainButton
        label={isRunning ? t("wait") : t("save")}
        isDisabled={isRunning || !hasChange}
        onPress={save}
      />
    </>
  );
};

const Account = ({ user, tourneys }: { user: User; tourneys: Tourney[] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const adminIds = getAdminIds(user);
  const names = tourneys
    .filter(({ id }) => adminIds.includes(id))
    .map(({ name }) => name);
  return (
    <View style={styles.account}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.line}
        onPress={() => setIsOpen(!isOpen)}
      >
        <View style={styles.text}>
          <Text style={styles.login}>{user.login}</Text>
          {names.length > 0 && (
            <Text style={styles.help}>{names.join(", ")}</Text>
          )}
        </View>
        <Text>{isOpen ? "▴" : "▾"}</Text>
      </Pressable>
      {isOpen && (
        <View style={styles.details}>
          <NewCode {...user} />
          {/* a player stays connected for a year, with a short code */}
          {user.role != "PLAYER" && <Rights user={user} tourneys={tourneys} />}
        </View>
      )}
    </View>
  );
};

// for the main admin: a lost code or password, and the rights on the tourneys
const AccountList = () => {
  const [text, setText] = useState("");
  const search = text.trim().toLowerCase();
  const enabled = search.length > 1;
  // not kept on the phone
  const { data, isError } = useQuery({
    queryKey: ["users"],
    queryFn: async (): Promise<User[]> => JSON.parse(await call("user/list")),
    enabled,
  });
  // with the hidden ones, unlike the list of the home page
  const { data: tourneys = [] } = useQuery({
    queryKey: ["users", "tourneys"],
    queryFn: async (): Promise<Tourney[]> =>
      JSON.parse(await call("cjoli/tourneys")),
    enabled,
  });
  const users = data
    ?.filter(({ login }) => login.toLowerCase().includes(search))
    .sort((a, b) => a.login.localeCompare(b.login));
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("accounts")}
      </Text>
      <Field label={t("searchAccount")} value={text} onChange={setText} />
      {enabled && (
        <>
          {isError && <Text>{t("checkConnection")}</Text>}
          {users?.length == 0 && <Text>{t("noAccount")}</Text>}
          {users
            ?.slice(0, MAX_ACCOUNTS)
            .map((user) => (
              <Account key={user.id} user={user} tourneys={tourneys} />
            ))}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  account: {
    borderColor: "#d1d5db",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  details: { gap: 8, paddingBottom: 12 },
  line: { alignItems: "center", flexDirection: "row", gap: 8, minHeight: 48 },
  text: { flex: 1 },
  login: { fontWeight: "600" },
  help: { color: "#4b5563" },
  code: { flex: 1, fontSize: 22, fontWeight: "bold", letterSpacing: 3 },
});

export default AccountList;
