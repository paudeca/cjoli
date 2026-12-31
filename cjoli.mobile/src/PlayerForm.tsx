import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { TeamPlayer } from "../../cjoli.client/src/models";
import { Field } from "./EventForm";
import { getDayFormat, t } from "./i18n";
import MainButton from "./MainButton";
import { parseDate } from "./roster";
import { toNumber } from "./scoring";
import { playersQuery } from "./useScoring";

interface PlayerFormProps {
  uid: string;
  // id 0: a new one
  player: TeamPlayer;
  roster: TeamPlayer[];
  isRunning: boolean;
  onSave: (player: TeamPlayer) => void;
  onRemove: () => void;
  onCancel: () => void;
}

const toText = (value?: number | null) => (value == null ? "" : `${value}`);

const PlayerForm = ({
  uid,
  player,
  roster,
  isRunning,
  onSave,
  onRemove,
  onCancel,
}: PlayerFormProps) => {
  const isNew = !player.id;
  const [name, setName] = useState(player.name);
  // the player of another team
  const [playerId, setPlayerId] = useState(player.playerId);
  const [number, setNumber] = useState(
    isNew && !player.number ? "" : toText(player.number),
  );
  const [tourneyNumber, setTourneyNumber] = useState(
    toText(player.tourneyNumber),
  );
  const [endDate, setEndDate] = useState(
    player.endDate ? dayjs(player.endDate).format("DD/MM/YYYY") : "",
  );
  const { data: players = [] } = useQuery({
    ...playersQuery(uid),
    enabled: isNew,
  });
  const search = name.trim().toLowerCase();
  const others =
    isNew && !playerId && search.length > 1
      ? players
          .filter(
            (p) =>
              p.name.toLowerCase().includes(search) &&
              !roster.some(({ playerId: id }) => id == p.id),
          )
          .slice(0, 5)
      : [];
  const date = parseDate(endDate);
  const isValid =
    !!name.trim() &&
    toNumber(number) !== undefined &&
    (!tourneyNumber.trim() || toNumber(tourneyNumber) !== undefined) &&
    (!endDate.trim() || !!date);

  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>
        {isNew ? t("addPlayer") : player.name}
      </Text>
      <Field
        label={t("playerName")}
        value={name}
        maxLength={100}
        onChange={(value) => {
          setName(value);
          if (isNew) setPlayerId(0);
        }}
      />
      {others.length > 0 && (
        <View>
          <Text style={styles.help}>{t("otherTeamPlayers")}</Text>
          {others.map((other) => (
            <Pressable
              key={other.id}
              accessibilityRole="button"
              style={styles.other}
              onPress={() => {
                setName(other.name);
                setPlayerId(other.id);
              }}
            >
              <Text>
                {other.name} ({other.teams.join(", ")})
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Field
        label={t("usualNumber")}
        value={number}
        keyboardType="number-pad"
        maxLength={3}
        onChange={setNumber}
      />
      <Field
        label={t("tourneyNumber")}
        value={tourneyNumber}
        keyboardType="number-pad"
        maxLength={3}
        onChange={setTourneyNumber}
      />
      <Field
        label={t("endDate")}
        // the words confirm the order of the day and the month
        help={
          date ? dayjs(date).format(`${getDayFormat()} YYYY`) : t("dateExample")
        }
        value={endDate}
        keyboardType="numeric"
        isWide
        onChange={setEndDate}
      />
      <MainButton
        label={isRunning ? t("wait") : t("save")}
        isDisabled={isRunning || !isValid}
        onPress={() =>
          onSave({
            ...player,
            playerId,
            name: name.trim(),
            number: Number(number),
            tourneyNumber: toNumber(tourneyNumber),
            endDate: date,
          })
        }
      />
      <MainButton label={t("cancel")} isOutline onPress={onCancel} />
      {!isNew && (
        <MainButton
          label={t("remove")}
          isOutline
          isDisabled={isRunning}
          onPress={() =>
            Alert.alert(t("remove"), t("removePlayer", { name: player.name }), [
              { text: t("cancel"), style: "cancel" },
              { text: t("remove"), style: "destructive", onPress: onRemove },
            ])
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  help: { color: "#4b5563" },
  other: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    justifyContent: "center",
    minHeight: 48,
  },
});

export default PlayerForm;
