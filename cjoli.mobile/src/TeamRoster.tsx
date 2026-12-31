import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { TeamPlayer } from "../../cjoli.client/src/models";
import { playerHistoryQuery } from "./api";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { isActivePlayer } from "./matchSheet";
import type { PlayerDetailsProps } from "./PlayerDetails";
import PlayerForm from "./PlayerForm";
import PlayerListForm from "./PlayerListForm";
import {
  getLastTourney,
  getNumber,
  getPresenceChanges,
  getUnknownNumbers,
  newPlayer,
} from "./roster";
import { useTheme } from "./ThemeContext";
import UnknownNumber from "./UnknownNumber";
import { useRosterSaving } from "./useScoring";

interface PlayerRowProps {
  uid: string;
  teamId: number;
  player: TeamPlayer;
  isActive: boolean;
  isDisabled: boolean;
  onEdit: () => void;
}

const PlayerRow = ({
  uid,
  teamId,
  player,
  isActive,
  isDisabled,
  onEdit,
}: PlayerRowProps) => {
  const { isAbsent, name, endDate } = player;
  // one by row: the next player can be ticked while this one is being saved
  const { isRunning, error, save } = useRosterSaving(uid, teamId);
  // shown at once, until the server gives it
  const [pending, setPending] = useState<boolean>();
  useEffect(() => setPending(undefined), [isAbsent]);
  const isPresent = isActive && !(pending ?? isAbsent);

  return (
    <View style={styles.player}>
      <View style={styles.line}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`#${getNumber(player)} ${name}`}
          accessibilityState={{ checked: isPresent, disabled: !isActive }}
          disabled={!isActive || isRunning || isDisabled}
          style={[styles.line, { flex: 1 }]}
          onPress={async () => {
            setPending(isPresent);
            if (!(await save([{ ...player, isAbsent: isPresent }]))) {
              setPending(undefined);
            }
          }}
        >
          <View style={[styles.box, !isActive && styles.left]}>
            {isPresent && <Text style={styles.tick}>✓</Text>}
          </View>
          <Text style={styles.number}>{getNumber(player)}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, !isPresent && styles.help]}>{name}</Text>
            {!!endDate && (
              <Text style={styles.help}>
                {t("until", { date: dayjs(endDate).format("DD/MM/YYYY") })}
              </Text>
            )}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("edit")} : ${name}`}
          disabled={isDisabled}
          style={styles.link}
          onPress={onEdit}
        >
          <Text style={styles.linkText}>{t("edit")}</Text>
        </Pressable>
      </View>
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
};

// for the admins: the permanent players, and who plays the tourney
const TeamRoster = ({ ranking, getTeam, teamId }: PlayerDetailsProps) => {
  const { tourney } = ranking;
  const { uid } = tourney;
  const { card } = useTheme();
  const { isRunning, error, save, remove } = useRosterSaving(uid, teamId);
  const [form, setForm] = useState<"list" | TeamPlayer>();
  const { data: history = [] } = useQuery(playerHistoryQuery(uid, teamId));

  const roster = tourney.teams.find(({ id }) => id == teamId)?.roster ?? [];
  const isActive = (player: TeamPlayer) =>
    isActivePlayer(player, tourney.startTime);
  const active = roster.filter(isActive);
  const present = active.filter((p) => !p.isAbsent);
  const unknown = getUnknownNumbers(tourney, teamId, getTeam);
  const last = getLastTourney(history, tourney);

  const close = () => setForm(undefined);
  const saveForm = async (players: TeamPlayer[]) => {
    if (await save(players)) close();
  };

  const renderPresence = (label: string, changes: TeamPlayer[]) => {
    const absents = changes.filter((p) => p.isAbsent).length;
    // the ones who come, less the ones who go
    const count = present.length + changes.length - 2 * absents;
    return (
      <MainButton
        label={label}
        isOutline
        isDisabled={isRunning || changes.length == 0}
        onPress={() =>
          Alert.alert(
            label,
            t("presentCount", { count, total: active.length }),
            [
              { text: t("cancel"), style: "cancel" },
              { text: t("save"), onPress: () => save(changes) },
            ],
          )
        }
      />
    );
  };

  const renderContent = () => {
    if (form == "list") {
      return (
        <PlayerListForm
          roster={roster}
          isRunning={isRunning}
          onSave={saveForm}
          onCancel={close}
        />
      );
    }
    if (form) {
      return (
        <PlayerForm
          uid={uid}
          player={form}
          roster={roster}
          isRunning={isRunning}
          onSave={(player) => saveForm([player])}
          onRemove={async () => {
            if (await remove(form.id)) close();
          }}
          onCancel={close}
        />
      );
    }
    return (
      <>
        <Text accessibilityRole="header" style={styles.title}>
          {t("permanentPlayers")}
        </Text>
        {unknown.length > 0 && (
          <View style={styles.unknown}>
            <Text style={styles.warning}>⚠️ {t("unknownNumbers")}</Text>
            {unknown.map((line) => (
              <UnknownNumber
                key={line.stats.number}
                unknown={line}
                present={present}
                isRunning={isRunning}
                onAdd={() => setForm(newPlayer({ number: line.stats.number }))}
                onSave={(player) => save([player])}
              />
            ))}
          </View>
        )}
        {active.length > 0 && (
          <>
            <Text style={styles.count}>
              {isRunning
                ? t("wait")
                : t("presentCount", {
                    count: present.length,
                    total: active.length,
                  })}
            </Text>
            <Text style={styles.help}>{t("tickPresent")}</Text>
            {renderPresence(t("tickAll"), getPresenceChanges(active))}
            {last &&
              renderPresence(t("likeLast"), getPresenceChanges(active, last))}
          </>
        )}
        <View>
          {[...active, ...roster.filter((p) => !isActive(p))].map((player) => (
            <PlayerRow
              key={player.id}
              uid={uid}
              teamId={teamId}
              player={player}
              isActive={isActive(player)}
              isDisabled={isRunning}
              onEdit={() => setForm(player)}
            />
          ))}
        </View>
        <MainButton
          label={t("addPlayer")}
          onPress={() => setForm(newPlayer({}))}
        />
        <MainButton
          label={t("addPlayers")}
          isOutline
          onPress={() => setForm("list")}
        />
      </>
    );
  };

  return (
    <View style={[styles.card, card]}>
      {renderContent()}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 12, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  count: { fontSize: 16, fontWeight: "600" },
  help: { color: "#4b5563" },
  player: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
  },
  line: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 48 },
  box: {
    alignItems: "center",
    borderColor: "#4b5563",
    borderRadius: 6,
    borderWidth: 2,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  left: { borderColor: "#d1d5db" },
  tick: { fontSize: 18, fontWeight: "bold", lineHeight: 22 },
  number: { fontWeight: "bold", textAlign: "right", width: 32 },
  name: { fontSize: 16 },
  link: { justifyContent: "center", minHeight: 48, paddingHorizontal: 8 },
  linkText: { textDecorationLine: "underline" },
  unknown: {
    backgroundColor: "#fef3c7",
    borderRadius: 8,
    gap: 12,
    padding: 12,
  },
  warning: { fontWeight: "600" },
  error: { color: "#b91c1c", fontWeight: "600" },
});

export default TeamRoster;
