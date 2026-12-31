import { StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { addRanks, formatRank, getPlayers } from "./forecasts";
import { formatDecimal, t } from "./i18n";
import { usePlayer } from "./player";
import { createGetTeamById } from "./ranking";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";

const getRules = (): [number, string][] => [
  [10, t("ruleExact")],
  [5, t("ruleResult")],
  [2, t("ruleDiff")],
  [1, t("ruleGoals")],
];

const Title = ({ children }: { children: string }) => (
  <Text accessibilityRole="header" style={styles.title}>
    {children}
  </Text>
);

// same tables as on the website
const ForecastRankings = ({
  ranking,
  myTeamId,
}: {
  ranking: Ranking;
  myTeamId?: number;
}) => {
  const { card, star } = useTheme();
  const player = usePlayer();
  const getTeamById = createGetTeamById(ranking);
  const rows = getPlayers(ranking);
  const players = rows.filter((row) => row.userId);
  const mine = players.find((row) => row.userId == player?.id);
  const teams = addRanks(
    // absent from a ranking saved by an older version
    ranking.scores.bet?.teams ?? [],
    (a, b) => a.score == b.score,
  );
  const points = [styles.points, { color: star }];

  return (
    <>
      {mine && (
        <View style={[styles.card, card, styles.line]}>
          <Text style={styles.myRank}>{formatRank(mine.rank)}</Text>
          <View style={styles.name}>
            <Text style={styles.bold}>{t("myPlace")}</Text>
            <Text style={styles.info}>
              {mine.rank} / {players.length} ·{" "}
              {t("countPerfects", { count: mine.perfect })}
            </Text>
          </View>
          <Text style={points}>{t("point", { count: mine.score })}</Text>
        </View>
      )}
      <View style={[styles.card, card]}>
        <Title>{t("playerRanking")}</Title>
        {players.length == 0 ? (
          <Text style={styles.info}>{t("noRanking")}</Text>
        ) : (
          <>
            <Text style={[styles.info, styles.legend]}>
              {t("perfects")} · {t("points")}
            </Text>
            {rows.map((row) => {
              const team = getTeamById(row.teamId);
              return (
                <View
                  key={row.userId}
                  style={[styles.row, row == mine && styles.mine]}
                >
                  <Text style={styles.rank}>{formatRank(row.rank)}</Text>
                  <View style={styles.name}>
                    <Text style={styles.bold}>{row.login}</Text>
                    {team && (
                      <View style={styles.line}>
                        <TeamName team={team} />
                      </View>
                    )}
                  </View>
                  <Text
                    accessibilityLabel={t("countPerfects", {
                      count: row.perfect,
                    })}
                    style={styles.perfect}
                  >
                    {row.perfect}
                  </Text>
                  <Text
                    accessibilityLabel={t("point", { count: row.score })}
                    style={points}
                  >
                    {row.score}
                  </Text>
                </View>
              );
            })}
          </>
        )}
      </View>
      {teams.length > 0 && (
        <View style={[styles.card, card]}>
          <Title>{t("teamRanking")}</Title>
          <Text style={styles.info}>{t("teamRankingHelp")}</Text>
          {teams.map(({ teamId, rank, score, players: count }) => {
            const team = getTeamById(teamId);
            return (
              team && (
                <View
                  key={teamId}
                  style={[styles.row, teamId == myTeamId && styles.mine]}
                >
                  <Text style={styles.rank}>{formatRank(rank)}</Text>
                  <View style={styles.name}>
                    <View style={styles.line}>
                      <TeamName team={team} />
                    </View>
                    <Text style={styles.info}>
                      {t("participants", { count })}
                    </Text>
                  </View>
                  <Text style={points}>{formatDecimal(String(score))}</Text>
                </View>
              )
            );
          })}
        </View>
      )}
      <View style={[styles.card, card]}>
        <Title>{t("rules")}</Title>
        {getRules().map(([value, label]) => (
          <View key={value} style={styles.row}>
            <Text style={styles.rule}>+{value}</Text>
            <Text style={styles.name}>{label}</Text>
          </View>
        ))}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  legend: { textAlign: "right" },
  row: {
    alignItems: "center",
    borderColor: "#d1d5db",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingVertical: 6,
  },
  mine: { backgroundColor: "#fef3c7" },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
  rank: { fontSize: 16, textAlign: "center", width: 32 },
  myRank: { fontSize: 24, fontWeight: "bold" },
  name: { flex: 1 },
  bold: { fontWeight: "bold" },
  info: { color: "#4b5563" },
  perfect: { textAlign: "center", width: 28 },
  points: {
    fontSize: 16,
    fontWeight: "bold",
    minWidth: 44,
    textAlign: "right",
  },
  rule: { fontSize: 16, fontWeight: "bold", textAlign: "center", width: 40 },
});

export default ForecastRankings;
