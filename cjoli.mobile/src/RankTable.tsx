import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Score, Squad, Tourney } from "../../cjoli.client/src/models";
import FavoriteButton from "./FavoriteButton";
import { t } from "./i18n";
import { COMPACT_STATS, getStats, type GetTeam } from "./ranking";
import ScoreDetails, { ScoreTies } from "./ScoreDetails";
import TeamLink from "./TeamLink";
import { useTheme } from "./ThemeContext";

interface RankTableProps {
  title: string;
  tourney: Tourney;
  // the groups of the table
  squads: Squad[];
  scores: Score[];
  // the places won or lost with the tried scores, by position
  moves?: Map<number, number>;
  getTeam: GetTeam;
  saveMyTeam: (teamId?: number) => void;
}

const RankTable = ({
  title,
  tourney,
  squads,
  scores,
  moves,
  getTeam,
  saveMyTeam,
}: RankTableProps) => {
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<number>();
  const allStats = getStats(tourney);
  const stats = allStats.filter((s) => COMPACT_STATS.includes(s.key));
  const otherStats = allStats.filter((s) => !COMPACT_STATS.includes(s.key));
  const { card, secondary, onSecondary } = useTheme();
  const points = [
    styles.points,
    { backgroundColor: secondary, color: onSecondary },
  ];
  const penalties = new Map(
    squads.flatMap((squad) => squad.positions).map((p) => [p.id, p.penalty]),
  );

  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.row}>
        <Text style={[styles.rank, styles.head]}>#</Text>
        <Text style={[styles.head, { flex: 1 }]}>{t("team")}</Text>
        {stats.map(({ key, label, info }) => (
          <Text
            key={key}
            accessibilityLabel={info}
            style={[styles.stat, styles.head]}
          >
            {label}
          </Text>
        ))}
        <Text style={points}>{t("pointsShort")}</Text>
      </View>
      {scores.map((score, index) => {
        const team = getTeam(score.positionId);
        const details = { tourney, squads, scores, index, getTeam };
        const isOpen = openId == score.positionId;
        const penalty = penalties.get(score.positionId);
        const move = moves?.get(score.positionId);
        return (
          <View
            key={score.positionId}
            style={[styles.team, team.isMine && styles.mine]}
          >
            <View style={styles.line}>
              <Text style={styles.rank}>{score.rank}</Text>
              <TeamLink team={team} />
              {!!move && (
                <Text
                  accessibilityLabel={t(move > 0 ? "placesUp" : "placesDown", {
                    count: Math.abs(move),
                  })}
                  style={{ color: move > 0 ? "#15803d" : "#b91c1c" }}
                >
                  {move > 0 ? "▲" : "▼"}
                  {Math.abs(move)}
                </Text>
              )}
              {!!penalty && <Text style={styles.penalty}>{-penalty}P</Text>}
              <FavoriteButton team={team} saveMyTeam={saveMyTeam} />
              {stats.map(({ key, info }) => (
                <Text
                  key={key}
                  accessibilityLabel={`${info} : ${score[key]}`}
                  style={styles.stat}
                >
                  {String(score[key])}
                </Text>
              ))}
              <Text style={points}>{score.total}</Text>
            </View>
            <ScoreTies {...details} />
            {showAll && (
              <View style={styles.others}>
                {otherStats.map(({ key, label, info }) => (
                  <Text
                    key={key}
                    accessibilityLabel={`${info} : ${score[key]}`}
                    style={styles.other}
                  >
                    {label} : {String(score[key])}
                  </Text>
                ))}
                {score.game > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t("pointsDetails")} : ${team.name}`}
                    accessibilityState={{ expanded: isOpen }}
                    style={styles.details}
                    onPress={() =>
                      setOpenId(isOpen ? undefined : score.positionId)
                    }
                  >
                    <Text style={styles.head}>
                      {t("pointsDetails")}
                      {isOpen ? "  ▴" : "  ▾"}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
            {showAll && isOpen && <ScoreDetails {...details} />}
          </View>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showAll }}
        style={styles.all}
        onPress={() => setShowAll(!showAll)}
      >
        <Text style={styles.head}>
          {t("allStats")}
          {showAll ? "  ▴" : "  ▾"}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", minHeight: 40 },
  team: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
  },
  line: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  mine: { backgroundColor: "#fef3c7" },
  head: { fontWeight: "bold" },
  rank: { width: 24, textAlign: "center" },
  stat: { width: 24, textAlign: "center" },
  others: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    columnGap: 8,
    paddingBottom: 8,
  },
  details: { justifyContent: "center", minHeight: 44 },
  other: { color: "#4b5563" },
  all: { alignItems: "center", justifyContent: "center", minHeight: 48 },
  points: {
    width: 38,
    marginLeft: 4,
    textAlign: "center",
    borderRadius: 6,
    fontWeight: "bold",
    paddingVertical: 6,
  },
  penalty: { color: "#b91c1c", fontWeight: "bold" },
});

export default RankTable;
