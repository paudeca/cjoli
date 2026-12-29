import { StyleSheet, Text, View } from "react-native";
import type { Score, Tourney } from "../../cjoli.client/src/models";
import FavoriteButton from "./FavoriteButton";
import { getStats, type GetTeam } from "./ranking";
import TeamLink from "./TeamLink";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";

interface RankTableProps {
  title: string;
  tourney: Tourney;
  scores: Score[];
  getTeam: GetTeam;
  saveMyTeam: (teamId?: number) => void;
}

const RankTable = ({
  title,
  tourney,
  scores,
  getTeam,
  saveMyTeam,
}: RankTableProps) => {
  const stats = getStats(tourney);
  const { card, secondary, onSecondary } = useTheme();
  const points = [
    styles.points,
    { backgroundColor: secondary, color: onSecondary },
  ];
  const penalties = new Map(
    tourney.phases
      .flatMap((phase) => phase.squads)
      .flatMap((squad) => squad.positions)
      .map((p) => [p.id, p.penalty]),
  );

  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.row}>
        <Text style={[styles.rank, styles.head]}>#</Text>
        <Text style={[styles.head, { flex: 1 }]}>Équipe</Text>
        <Text style={points}>PTS</Text>
      </View>
      {scores.map((score) => {
        const team = getTeam(score.positionId);
        const penalty = penalties.get(score.positionId);
        return (
          <View
            key={score.positionId}
            style={[styles.row, team.isMine && styles.mine]}
          >
            <Text style={styles.rank}>{score.rank}</Text>
            <View style={styles.team}>
              <View style={styles.name}>
                <TeamName team={team} hideStar />
                {!!penalty && <Text style={styles.penalty}>{-penalty}P</Text>}
                <FavoriteButton team={team} saveMyTeam={saveMyTeam} />
                <TeamLink team={team} />
              </View>
              <View style={styles.stats}>
                {stats.map(({ key, label, info }) => (
                  <Text
                    key={key}
                    accessibilityLabel={`${info} : ${score[key]}`}
                    style={styles.stat}
                  >
                    {label}:{String(score[key])}
                  </Text>
                ))}
              </View>
            </View>
            <Text style={points}>{score.total}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
  },
  mine: { backgroundColor: "#fef3c7" },
  head: { fontWeight: "bold" },
  rank: { width: 28, textAlign: "center" },
  team: { flex: 1, paddingVertical: 6 },
  name: { flexDirection: "row", alignItems: "center", gap: 4 },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: 4,
  },
  stat: { color: "#4b5563", fontSize: 12 },
  points: {
    width: 44,
    textAlign: "center",
    borderRadius: 6,
    fontWeight: "bold",
    paddingVertical: 6,
  },
  penalty: { color: "#b91c1c", fontWeight: "bold" },
});

export default RankTable;
