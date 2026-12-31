import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { playerHistoryQuery } from "./api";
import type { Period } from "./compare";
import { t } from "./i18n";
import MainButton from "./MainButton";
import {
  getHistoryStats,
  getPlayerStats,
  sortPlayers,
  type PlayerStat,
} from "./matchSheet";
import PlayerDetails, { type PlayerDetailsProps } from "./PlayerDetails";
import Tabs from "./Tabs";
import TeamRoster from "./TeamRoster";
import { useTheme } from "./ThemeContext";
import { useRights } from "./useScoring";

const getColumns = () =>
  [
    { key: "points", label: t("points"), info: t("points") },
    { key: "goals", label: t("goalsShort"), info: t("goals") },
    { key: "assists", label: t("assistsShort"), info: t("assists") },
    { key: "penalties", label: t("penaltiesShort"), info: t("statPenalty") },
  ] as const;

// the players of a team, in the tourney or in all its tourneys
const TeamPlayers = (props: PlayerDetailsProps) => {
  const { ranking, getTeam, teamId } = props;
  const { tourney } = ranking;
  const { card } = useTheme();
  const { isAdmin } = useRights(tourney);
  const [period, setPeriod] = useState<Period>("tourney");
  const [sort, setSort] = useState<PlayerStat>("points");
  const [openId, setOpenId] = useState<string>();
  const isHistory = period != "tourney";
  const {
    data: history,
    isError,
    refetch,
  } = useQuery({
    ...playerHistoryQuery(tourney.uid, teamId),
    enabled: isHistory,
  });
  const players = isHistory
    ? getHistoryStats(
        tourney.teams.find((team) => team.id == teamId)?.roster ?? [],
        (history ?? []).filter(
          (h) => period == "allTime" || h.season == tourney.season,
        ),
      )
    : getPlayerStats(tourney, teamId, getTeam);
  const isReady = !isHistory || !!history;
  return (
    <>
      <Tabs
        tabs={[
          { id: "tourney", label: t("thisTourney") },
          { id: "season", label: t("oneSeason") },
          { id: "allTime", label: t("allSeasons") },
        ]}
        selected={period}
        onSelect={setPeriod}
      />
      <View style={[styles.card, card]}>
        {!isReady && !isError && (
          <ActivityIndicator accessibilityLabel={t("loading")} />
        )}
        {!isReady && isError && (
          <>
            <Text style={styles.empty}>{t("notLoaded")}</Text>
            <MainButton label={t("retry")} onPress={() => refetch()} />
          </>
        )}
        {isReady && players.length == 0 && (
          <Text style={styles.empty}>{t("noPlayerStat")}</Text>
        )}
        {players.length > 0 && (
          <View style={styles.player}>
            <Text style={styles.number}>#</Text>
            <Text style={styles.playerName}>{t("player")}</Text>
            {getColumns().map(({ key, label, info }) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={info}
                accessibilityState={{ selected: sort == key }}
                style={[styles.head, sort == key && styles.sorted]}
                onPress={() => setSort(key)}
              >
                <Text style={styles.headText}>
                  {label}
                  {sort == key ? " ▾" : ""}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        {sortPlayers(players, sort).map((player) => {
          const id = `${player.playerId ?? `#${player.number}`}`;
          const isOpen = openId == id;
          return (
            <View key={id}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityLabel={[
                  `#${player.number} ${player.name}`,
                  ...getColumns().map(
                    ({ key, info }) => `${info} : ${player[key]}`,
                  ),
                ].join(", ")}
                style={styles.player}
                onPress={() => setOpenId(isOpen ? undefined : id)}
              >
                <Text style={styles.number}>{player.number}</Text>
                <Text style={styles.name}>{player.name || "-"}</Text>
                {getColumns().map(({ key }) => (
                  <Text
                    key={key}
                    style={[styles.count, sort == key && styles.sorted]}
                  >
                    {player[key]}
                  </Text>
                ))}
              </Pressable>
              {isOpen && <PlayerDetails {...props} player={player} />}
            </View>
          );
        })}
      </View>
      {isAdmin && <TeamRoster {...props} />}
    </>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  player: {
    alignItems: "stretch",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    flexDirection: "row",
    minHeight: 44,
  },
  number: {
    alignSelf: "center",
    fontWeight: "bold",
    textAlign: "center",
    width: 32,
  },
  playerName: { alignSelf: "center", flex: 1, fontWeight: "bold" },
  name: { alignSelf: "center", flex: 1, textDecorationLine: "underline" },
  head: { justifyContent: "center", width: 50 },
  headText: { fontSize: 12, fontWeight: "bold", textAlign: "center" },
  count: { textAlign: "center", textAlignVertical: "center", width: 50 },
  sorted: { backgroundColor: "#f3f4f6", fontWeight: "bold" },
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
});

export default TeamPlayers;
