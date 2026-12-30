import dayjs from "dayjs";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type {
  EventPhase,
  Match,
  Phase,
} from "../../cjoli.client/src/models";
import {
  getDays,
  getDefaultDay,
  getDisplayScore,
  getEventLabel,
  getPodium,
  getTeamDays,
  isLiveMatch,
  splitDone,
} from "./matches";
import type { GetTeam, TeamInfo } from "./ranking";
import ScoreBadge from "./ScoreBadge";
import Star from "./Star";
import Tabs from "./Tabs";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";

export const MatchCard = ({
  match,
  squadName,
  getTeam,
}: {
  match: Match;
  squadName?: string;
  getTeam: GetTeam;
}) => {
  const router = useRouter();
  const { uid } = useLocalSearchParams<{ uid: string }>();
  // a friendly match has no sheet
  const canOpen = !match.isEvent;
  const isLive = isLiveMatch(match);
  const score = getDisplayScore(match);
  const details = [
    match.isEvent ? "🤝 Match amical" : squadName,
    match.location,
  ].filter(Boolean);

  return (
    <Pressable
      disabled={!canOpen}
      accessibilityRole={canOpen ? "button" : undefined}
      accessibilityHint={canOpen ? "Ouvre la feuille de match" : undefined}
      style={[styles.card, useTheme().card]}
      onPress={() =>
        router.push({
          pathname: "/[uid]/match/[matchId]",
          params: { uid, matchId: match.id },
        })
      }
    >
      <View style={styles.row}>
        <Text style={styles.header}>
          <Text style={styles.time}>{dayjs(match.time).format("LT")}</Text>
          {details.map((detail) => ` · ${detail}`)}
        </Text>
        {isLive && <Text style={styles.live}>En direct</Text>}
        {canOpen && (
          <Text importantForAccessibility="no" style={styles.arrow}>
            ›
          </Text>
        )}
      </View>
      {[true, false].map((isA) => {
        const penalty = isA ? match.penaltyA : match.penaltyB;
        return (
          <View key={String(isA)} style={[styles.row, styles.team]}>
            <TeamName
              team={getTeam(isA ? match.positionIdA : match.positionIdB)}
            />
            {(isA ? match.forfeitA : match.forfeitB) && (
              <Text style={styles.forfeit}>Forfait</Text>
            )}
            {!!penalty && <Text style={styles.penalty}>{penalty}P</Text>}
            {(match.done || isLive) && <ScoreBadge match={score} isA={isA} />}
          </View>
        );
      })}
    </Pressable>
  );
};

const EventCard = ({
  event,
  getTeam,
  getTeamById,
}: {
  event: EventPhase;
  getTeam: GetTeam;
  getTeamById: (teamId?: number) => TeamInfo | undefined;
}) => {
  const { first, second, third } = getPodium(event);
  const podium = [
    { icon: "🥇", team: getTeamById(first) },
    { icon: "🥈", team: getTeamById(second) },
    { icon: "🥉", team: getTeamById(third) },
  ];
  const { card, onPrimary } = useTheme();
  const teams = event.positionIds.map((positionId) => getTeam(positionId));
  if (event.eventType != "Competition") {
    // a thin line between the matches
    const isMine = teams.some((team) => team.isMine);
    const color = isMine ? "black" : onPrimary;
    return (
      <View accessible style={[styles.thin, isMine && styles.mine]}>
        <Text style={{ color }}>
          <Text style={{ fontWeight: "bold" }}>
            {dayjs(event.time).format("LT")}
          </Text>
          {` ${getEventLabel(event)}`}
          {teams.length > 0 &&
            " · "}
          {isMine && <Star size={14} />}
          {teams.map((team) => team.name).join(", ")}
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.card, styles.event, card]}>
      <Text>
        <Text style={styles.time}>{dayjs(event.time).format("LT")}</Text>
        {` · ${getEventLabel(event)}`}
      </Text>
      {event.positionIds.map((positionId) => (
        <View key={positionId} style={[styles.row, styles.team]}>
          <TeamName team={getTeam(positionId)} />
        </View>
      ))}
      {podium.map(
        ({ icon, team }) =>
          team && (
            <View key={icon} style={[styles.row, styles.team]}>
              <Text>{icon}</Text>
              <TeamName team={team} />
            </View>
          ),
      )}
    </View>
  );
};

interface MatchListProps {
  phase: Phase;
  hasMyTeam: boolean;
  getTeam: GetTeam;
  getTeamById: (teamId?: number) => TeamInfo | undefined;
}

const MatchList = ({
  phase,
  hasMyTeam,
  getTeam,
  getTeamById,
}: MatchListProps) => {
  const { onPrimary } = useTheme();
  const [onlyMine, setOnlyMine] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [showDone, setShowDone] = useState(true);
  const isFiltered = hasMyTeam && onlyMine;
  const days = useMemo(() => {
    const allDays = getDays(phase);
    return isFiltered ? getTeamDays(allDays, getTeam) : allDays;
  }, [phase, isFiltered, getTeam]);
  const day = selected && days.has(selected) ? selected : getDefaultDay(days);
  const items = days.get(day ?? "") ?? [];
  const { count, visible } = splitDone(day, items);

  return (
    <View style={{ gap: 12 }}>
      {hasMyTeam && (
        <Tabs
          tabs={[
            { id: "all", label: "Tous les matchs" },
            { id: "mine", label: "Mon équipe", hasStar: true },
          ]}
          selected={onlyMine ? "mine" : "all"}
          onSelect={(id) => setOnlyMine(id == "mine")}
        />
      )}
      {!day && (
        <Text style={[styles.message, { color: onPrimary }]}>Aucun match.</Text>
      )}
      <Tabs
        tabs={[...days.keys()].map((key) => ({
          id: key,
          label: dayjs(key).format("ddd D MMM"),
        }))}
        selected={day ?? ""}
        onSelect={setSelected}
      />
      {count > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showDone }}
          style={[styles.done, { borderColor: onPrimary }]}
          onPress={() => setShowDone(!showDone)}
        >
          <Text style={{ color: onPrimary, fontWeight: "600" }}>
            {count == 1 ? "1 match terminé" : `${count} matchs terminés`}
            {showDone ? "  ▴" : "  ▾"}
          </Text>
        </Pressable>
      )}
      {(showDone ? items : visible).map((item) =>
        item.type == "match" ? (
          <MatchCard
            key={item.key}
            match={item.match}
            squadName={
              phase.squads.find((s) => s.id == item.match.squadId)?.name
            }
            getTeam={getTeam}
          />
        ) : (
          <EventCard
            key={item.key}
            event={item.event}
            getTeam={getTeam}
            getTeamById={getTeamById}
          />
        ),
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  event: { backgroundColor: "#e5e7eb" },
  thin: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 2 },
  mine: { backgroundColor: "#fef3c7", paddingVertical: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  team: { minHeight: 40 },
  header: { flex: 1, color: "#4b5563" },
  time: { color: "black", fontSize: 16, fontWeight: "bold" },
  live: {
    backgroundColor: "#b91c1c",
    borderRadius: 8,
    color: "white",
    fontWeight: "bold",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  arrow: { color: "#4b5563", fontSize: 22, lineHeight: 24 },
  forfeit: { color: "#b91c1c", fontWeight: "bold" },
  penalty: { color: "#92400e", fontWeight: "bold" },
  done: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  message: { fontSize: 16, textAlign: "center" },
});

export default MatchList;
