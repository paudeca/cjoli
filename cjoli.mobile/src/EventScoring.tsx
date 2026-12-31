import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { EventPhase, Match, Ranking } from "../../cjoli.client/src/models";
import { rankingQuery } from "./api";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { getPodium, type Podium } from "./matches";
import { createGetTeamById, type GetTeam, type TeamInfo } from "./ranking";
import ScoreForm from "./ScoreForm";
import TeamName from "./TeamName";
import { useEventScoring, useRights } from "./useScoring";

const PLACES = [
  { key: "first", icon: "🥇" },
  { key: "second", icon: "🥈" },
  { key: "third", icon: "🥉" },
] as const;

interface PodiumFormProps {
  event: EventPhase;
  teams: TeamInfo[];
  isRunning: boolean;
  onSave: (podium: Podium) => void;
  onCancel: () => void;
}

const PodiumForm = ({
  event,
  teams,
  isRunning,
  onSave,
  onCancel,
}: PodiumFormProps) => {
  const [podium, setPodium] = useState(() => getPodium(event));
  // the place whose teams are listed
  const [open, setOpen] = useState<keyof Podium>();
  return (
    <View style={styles.form}>
      {PLACES.map(({ key, icon }, i) => {
        const place = t("place", { count: i + 1 });
        const team = teams.find(({ id }) => id == podium[key]);
        const isOpen = open == key;
        // several players of a team can be on the podium
        const choose = (id?: number) => {
          setPodium({ ...podium, [key]: id });
          setOpen(undefined);
        };
        return (
          <View key={key}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${place} : ${team?.name ?? t("pickTeam")}`}
              accessibilityState={{ expanded: isOpen }}
              style={[styles.line, styles.place]}
              onPress={() => setOpen(isOpen ? undefined : key)}
            >
              <Text>{icon}</Text>
              {team ? (
                <TeamName team={team} hideStar />
              ) : (
                <Text style={styles.empty}>{t("pickTeam")}</Text>
              )}
              <Text>{isOpen ? "▴" : "▾"}</Text>
            </Pressable>
            {isOpen && (
              <View style={styles.list}>
                {team && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.line}
                    onPress={() => choose()}
                  >
                    <Text>{t("nobody")}</Text>
                  </Pressable>
                )}
                {teams.map((choice) => (
                  <Pressable
                    key={choice.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: choice == team }}
                    style={styles.line}
                    onPress={() => choose(choice.id)}
                  >
                    <TeamName team={choice} hideStar />
                    {choice == team && <Text>✓</Text>}
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        );
      })}
      <MainButton
        label={isRunning ? t("wait") : t("save")}
        isDisabled={isRunning || !PLACES.some(({ key }) => podium[key])}
        onPress={() => onSave(podium)}
      />
      <MainButton label={t("cancel")} isOutline onPress={onCancel} />
    </View>
  );
};

interface EventScoringProps {
  ranking: Ranking;
  event: EventPhase;
  // of a friendly match
  match?: Match;
  getTeam: GetTeam;
}

const Scoring = ({ ranking, event, match, getTeam }: EventScoringProps) => {
  const { tourney } = ranking;
  const { isAdmin } = useRights(tourney);
  const { isRunning, error, save } = useEventScoring(tourney.uid, event);
  const [isOpen, setIsOpen] = useState(false);
  if (!isAdmin) return null;

  const isDone = !!event.datas && !!JSON.parse(event.datas).done;
  const close = () => setIsOpen(false);
  const saveResult = async (result: object) => {
    if (await save({ ...result, done: true })) close();
  };
  const clear = () =>
    save({
      ...(match ? { scoreA: 0, scoreB: 0 } : { first: 0, second: 0, third: 0 }),
      done: false,
    });

  const renderForm = () => {
    const props = { isRunning, onCancel: close };
    if (match) {
      return (
        <ScoreForm
          {...props}
          match={match}
          teams={{
            A: getTeam(match.positionIdA),
            B: getTeam(match.positionIdB),
          }}
          onSave={({ scoreA, scoreB }) => saveResult({ scoreA, scoreB })}
        />
      );
    }
    const getTeamById = createGetTeamById(ranking);
    const teams = tourney.teams
      .flatMap(({ id }) => getTeamById(id) ?? [])
      .sort((a, b) => a.name.localeCompare(b.name));
    return (
      <PodiumForm {...props} event={event} teams={teams} onSave={saveResult} />
    );
  };

  return (
    <View style={styles.scoring}>
      {isOpen && renderForm()}
      {!isOpen && !isDone && (
        <MainButton
          label={t(match ? "enterFinalScore" : "choosePodium")}
          onPress={() => setIsOpen(true)}
        />
      )}
      {!isOpen && isDone && (
        <View style={styles.line}>
          <View style={styles.button}>
            <MainButton
              label={t("correct")}
              accessibilityLabel={t("correctResult")}
              isOutline
              onPress={() => setIsOpen(true)}
            />
          </View>
          <View style={styles.button}>
            <MainButton
              label={t("clear")}
              accessibilityLabel={t("clearResult")}
              isOutline
              isDisabled={isRunning}
              onPress={() =>
                Alert.alert(t("clearResultConfirm"), undefined, [
                  { text: t("cancel"), style: "cancel" },
                  { text: t("clear"), style: "destructive", onPress: clear },
                ])
              }
            />
          </View>
        </View>
      )}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
};

// for the admins: the score of a friendly match, or the podium of a contest.
// Out of the ranking, so the same during a simulation
const EventScoring = ({
  uid,
  ...props
}: Omit<EventScoringProps, "ranking"> & { uid: string }) => {
  const { data: ranking } = useQuery(rankingQuery(uid));
  return ranking && <Scoring ranking={ranking} {...props} />;
};

const styles = StyleSheet.create({
  scoring: { gap: 12, paddingTop: 12 },
  button: { flex: 1 },
  form: { gap: 12 },
  line: { alignItems: "center", flexDirection: "row", gap: 8, minHeight: 48 },
  place: {
    borderColor: "#6b7280",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  empty: { color: "#4b5563", flex: 1 },
  list: { paddingHorizontal: 12 },
  error: { color: "#b91c1c", fontWeight: "600" },
});

export default EventScoring;
