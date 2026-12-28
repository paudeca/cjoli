import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Score, Tourney } from "../../cjoli.client/src/models";
import { getStats, type GetTeam } from "./ranking";
import TeamName from "./TeamName";

interface RankTableProps {
  title: string;
  tourney: Tourney;
  scores: Score[];
  getTeam: GetTeam;
}

const RankTable = ({ title, tourney, scores, getTeam }: RankTableProps) => {
  const [opened, setOpened] = useState<number>();
  const penalties = new Map(
    tourney.phases
      .flatMap((phase) => phase.squads)
      .flatMap((squad) => squad.positions)
      .map((p) => [p.id, p.penalty]),
  );

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.row}>
        <Text style={[styles.rank, styles.head]}>#</Text>
        <Text style={[styles.head, { flex: 1 }]}>Équipe</Text>
        <Text style={[styles.cell, styles.points]}>PTS</Text>
        <Text style={[styles.cell, styles.head]}>PJ</Text>
        <Text style={[styles.cell, styles.head]}>+/-</Text>
      </View>
      {scores.map((score) => {
        const isOpen = opened == score.positionId;
        const team = getTeam(score.positionId);
        const penalty = penalties.get(score.positionId);
        return (
          <View key={score.positionId}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              style={[styles.row, team.isMine && styles.mine]}
              onPress={() => setOpened(isOpen ? undefined : score.positionId)}
            >
              <Text style={styles.rank}>{score.rank}</Text>
              <TeamName team={team} />
              {!!penalty && <Text style={styles.penalty}>{-penalty}P</Text>}
              <Text style={[styles.cell, styles.points]}>{score.total}</Text>
              <Text style={styles.cell}>{score.game}</Text>
              <Text style={styles.cell}>{score.goalDiff}</Text>
            </Pressable>
            {isOpen && (
              <View style={styles.details}>
                {getStats(tourney).map(({ key, info }) => (
                  <View key={key} style={styles.stat}>
                    <Text>{info}</Text>
                    <Text style={styles.head}>{String(score[key])}</Text>
                  </View>
                ))}
              </View>
            )}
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
  cell: { width: 38, textAlign: "center" },
  points: {
    backgroundColor: "#952721",
    borderRadius: 6,
    color: "white",
    fontWeight: "bold",
    paddingVertical: 6,
  },
  penalty: { color: "#b91c1c", fontWeight: "bold" },
  details: { backgroundColor: "#f3f4f6", paddingHorizontal: 12 },
  stat: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
});

export default RankTable;
