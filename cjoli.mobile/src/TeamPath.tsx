import { StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import { getResult, type GetTeam } from "./ranking";
import { RESULT_COLORS } from "./ScoreBadge";
import SimulatedScore from "./SimulatedScore";
import { getTeamPath } from "./simulation";
import TeamName from "./TeamName";

interface TeamPathProps {
  ranking: Ranking;
  teamId: number;
  getTeam: GetTeam;
}

// the simulated tourney of my team, from the first group to its last match
const TeamPath = ({ ranking, teamId, getTeam }: TeamPathProps) => (
  <View style={styles.path}>
    <Text accessibilityRole="header" style={styles.title}>
      {t("teamPath")}
    </Text>
    {getTeamPath(ranking, teamId).map(({ squad, rank, match }) => {
      if (!match) {
        return (
          <View key={squad.id} style={styles.line}>
            <Text style={styles.name}>{squad.name}</Text>
            <Text style={styles.rank}>{t("place", { count: rank ?? 0 })}</Text>
          </View>
        );
      }
      const isA = getTeam(match.positionIdA).id == teamId;
      const opponent = getTeam(isA ? match.positionIdB : match.positionIdA);
      return (
        <View key={match.id} style={styles.line}>
          <View style={styles.name}>
            <Text style={styles.label}>{match.name || squad.name}</Text>
            <View style={styles.team}>
              <TeamName team={opponent} hideStar />
            </View>
          </View>
          {/* my team first */}
          {[isA, !isA].map((side, i) =>
            match.done ? (
              <Text
                key={i}
                style={[styles.score, RESULT_COLORS[getResult(match, side)]]}
              >
                {side ? match.scoreA : match.scoreB}
              </Text>
            ) : (
              match.estimate && (
                <SimulatedScore key={i} match={match} isA={side} />
              )
            ),
          )}
        </View>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  path: { gap: 4, marginTop: 12 },
  title: { fontWeight: "bold" },
  line: {
    alignItems: "center",
    borderColor: "#9ca3af",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 4,
    minHeight: 44,
    paddingVertical: 4,
  },
  name: { flex: 1 },
  label: { color: "#4b5563" },
  team: { flexDirection: "row" },
  rank: { fontWeight: "600" },
  score: {
    borderRadius: 8,
    fontSize: 18,
    fontWeight: "bold",
    minWidth: 36,
    overflow: "hidden",
    paddingVertical: 2,
    textAlign: "center",
  },
});

export default TeamPath;
