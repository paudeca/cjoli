import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useIsFocused, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { galleryQuery, rankingQuery } from "./api";
import EventScoring from "./EventScoring";
import { t } from "./i18n";
import MainButton from "./MainButton";
import {
  friendlyToMatch,
  getEventLabel,
  getLateResults,
  hasDispute,
  isMatchDay,
} from "./matches";
import { call } from "./player";
import type { GetTeam } from "./ranking";
import { useTheme } from "./ThemeContext";
import { useRights } from "./useScoring";

// the tourney can have many matches without score
const MAX_MATCHES = 5;

interface ToDo {
  waitingPhotos: number;
  lastSynchro?: string | null;
}

const getPath = (uid: string) => `setting/tourney/${encodeURIComponent(uid)}`;

const Synchro = ({ uid, time }: { uid: string; time?: string | null }) => {
  const client = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const synchronize = async () => {
    setIsRunning(true);
    try {
      await call(`${getPath(uid)}/synchro`, {});
    } catch {
      Alert.alert(t("synchroError"), t("checkConnection"));
    } finally {
      await Promise.all(
        [rankingQuery(uid), galleryQuery(uid)].map(({ queryKey }) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
      setIsRunning(false);
    }
  };
  return (
    <View style={styles.group}>
      <Text>
        {t("lastSynchro", {
          time: time ? dayjs(time).format("dddd LT") : t("nothingReceived"),
        })}
      </Text>
      <MainButton
        label={isRunning ? t("wait") : t("synchronize")}
        isOutline
        isDisabled={isRunning}
        onPress={synchronize}
      />
    </View>
  );
};

interface ToDoCardProps {
  ranking: Ranking;
  getTeam: GetTeam;
}

const Content = ({ ranking, getTeam }: ToDoCardProps) => {
  const { tourney } = ranking;
  const { uid, tournify } = tourney;
  const { canScore } = useRights(tourney);
  const { card } = useTheme();
  const router = useRouter();
  // dataUpdatedAt: also displays the matches finished since
  const { data, dataUpdatedAt } = useQuery({
    // refreshed with the gallery, once a photo is validated
    queryKey: [...galleryQuery(uid).queryKey, "toDo"],
    queryFn: async (): Promise<ToDo> =>
      JSON.parse(await call(`${getPath(uid)}/toDo`)),
    subscribed: useIsFocused(),
    refetchInterval: 60000,
  });
  const now = dayjs(dataUpdatedAt || undefined);
  const { matches, events } = getLateResults(tourney, canScore, now);
  const waitingPhotos = data?.waitingPhotos ?? 0;
  const isOver = dayjs(tourney.endTime).isBefore(now);
  const count = matches.length + events.length + waitingPhotos;
  // the only place of the app to start it again
  const hasSynchro =
    !!data &&
    !!tournify &&
    (count > 0 || isMatchDay(tourney) || (!data.lastSynchro && !isOver));
  if (count == 0 && !hasSynchro) return null;

  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("toDo")}
      </Text>
      {waitingPhotos > 0 && (
        <Pressable
          accessibilityRole="button"
          style={styles.line}
          onPress={() =>
            router.push({
              pathname: "/[uid]/gallery",
              params: { uid, tab: "waiting" },
            })
          }
        >
          <Text style={styles.name}>
            📷 {t("photosToValidate", { count: waitingPhotos })}
          </Text>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      )}
      {matches.length > 0 && (
        <View>
          <Text style={styles.name}>
            {t(tournify ? "scoresMissing" : "scoresToEnter")} ({matches.length})
          </Text>
          {matches.slice(0, MAX_MATCHES).map((match) => (
            <Pressable
              key={match.id}
              accessibilityRole="button"
              accessibilityHint={t("openSheet")}
              style={styles.line}
              onPress={() =>
                router.push({
                  pathname: "/[uid]/match/[matchId]",
                  params: { uid, matchId: match.id },
                })
              }
            >
              <View style={styles.text}>
                <Text>
                  {getTeam(match.positionIdA).name} –{" "}
                  {getTeam(match.positionIdB).name}
                </Text>
                <Text style={styles.details}>
                  {[dayjs(match.time).format("dddd LT"), match.location]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
                {!!match.scoreEntries?.length && (
                  <Text style={hasDispute(match) && styles.dispute}>
                    {hasDispute(match)
                      ? `⚠️ ${t("differentScores")}`
                      : t("toConfirm")}{" "}
                    :{" "}
                    {match.scoreEntries
                      .map(({ scoreA, scoreB }) => `${scoreA} - ${scoreB}`)
                      .join(" / ")
                      // not cut in the middle of a score
                      .replaceAll(" ", "\u00a0")}
                  </Text>
                )}
              </View>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          ))}
        </View>
      )}
      {events.map((event) => {
        const isFriendly = event.eventType == "Friendly";
        return (
          <View key={event.id}>
            <Text style={styles.name}>
              {isFriendly
                ? event.positionIds.map((id) => getTeam(id).name).join(" – ")
                : getEventLabel(event)}
            </Text>
            <Text style={styles.details}>
              {dayjs(event.time).format("dddd LT")}
              {isFriendly && ` · ${t("friendly")}`}
            </Text>
            <EventScoring
              uid={uid}
              event={event}
              match={isFriendly ? friendlyToMatch(event) : undefined}
              getTeam={getTeam}
            />
          </View>
        );
      })}
      {hasSynchro && <Synchro uid={uid} time={data.lastSynchro} />}
    </View>
  );
};

// what waits for an admin. Hidden when there is nothing to do
const ToDoCard = (props: ToDoCardProps) => {
  const { isAdmin } = useRights(props.ranking.tourney);
  return isAdmin && <Content {...props} />;
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 16, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  group: { gap: 8 },
  line: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingVertical: 4,
  },
  text: { flex: 1 },
  name: { flexShrink: 1, fontSize: 16, fontWeight: "600" },
  details: { color: "#4b5563" },
  dispute: { color: "#b91c1c", fontWeight: "600" },
  arrow: { color: "#4b5563", fontSize: 22, marginLeft: "auto" },
});

export default ToDoCard;
