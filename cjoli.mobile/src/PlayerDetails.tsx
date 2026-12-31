import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { playerHistoryQuery } from "./api";
import { t } from "./i18n";
import {
  getPlayerMatches,
  getSeasonStats,
  type PlayerStats,
} from "./matchSheet";
import type { GetTeam } from "./ranking";

export interface PlayerDetailsProps {
  ranking: Ranking;
  getTeam: GetTeam;
  teamId: number;
}

export const StatsRow = ({
  label,
  stats,
}: {
  label: string;
  stats: PlayerStats;
}) => (
  <View accessible style={styles.row}>
    <Text style={{ flex: 1 }}>{label}</Text>
    <Text>
      {[
        { label: t("goals"), value: stats.goals },
        { label: t("assists"), value: stats.assists },
        { label: t("statPenalty"), value: stats.penalties },
      ]
        .filter(({ value }) => value > 0)
        .map(({ label, value }) => `${label} : ${value}`)
        .join(" · ")}
    </Text>
  </View>
);

// what a player did in each match of the tourney, then in each season
const PlayerDetails = ({
  ranking: { tourney },
  getTeam,
  teamId,
  player,
}: PlayerDetailsProps & { player: PlayerStats }) => {
  const { playerId } = player;
  const { data: history = [] } = useQuery({
    ...playerHistoryQuery(tourney.uid, teamId),
    // the others are not known from one tourney to another
    enabled: !!playerId,
  });
  const roster = tourney.teams.find((team) => team.id == teamId)?.roster ?? [];
  const matches = getPlayerMatches(tourney, teamId, getTeam, player);
  const seasons = playerId ? getSeasonStats(roster, history, playerId) : [];
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{t("matchByMatch")}</Text>
      {matches.length == 0 && <Text>{t("noPlayerEvent")}</Text>}
      {matches.map(({ match, stats }) => {
        const [a, b] = [match.positionIdA, match.positionIdB].map((id) =>
          getTeam(id),
        );
        return (
          <StatsRow
            key={match.id}
            label={(a.id == teamId ? b : a).name}
            stats={stats}
          />
        );
      })}
      {seasons.length > 0 && <Text style={styles.title}>{t("bySeason")}</Text>}
      {seasons.map(({ season, ...stats }) => (
        <StatsRow key={season ?? ""} label={season ?? "-"} stats={stats} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    marginVertical: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  title: { color: "#4b5563", fontSize: 13, paddingVertical: 4 },
  row: { flexDirection: "row", gap: 8, paddingVertical: 4 },
});

export default PlayerDetails;
