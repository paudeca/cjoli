import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import { getScorers } from "./matchSheet";
import PlayerDetails from "./PlayerDetails";
import { createGetTeamById, type GetTeam } from "./ranking";
import Tabs from "./Tabs";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";

const SHORT_COUNT = 5;

// the best players of the tourney, once a match sheet names one
const Scorers = ({
  ranking,
  getTeam,
}: {
  ranking: Ranking;
  getTeam: GetTeam;
}) => {
  const { card } = useTheme();
  const [sort, setSort] = useState<"goals" | "assists" | "points">("points");
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const { tourney } = ranking;
  if (getScorers(tourney, getTeam, "points").length == 0) return null;
  const players = getScorers(tourney, getTeam, sort);
  const getTeamById = createGetTeamById(ranking);
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("scorers")}
      </Text>
      <Tabs
        tabs={[
          { id: "points", label: t("points") },
          { id: "goals", label: t("goals") },
          { id: "assists", label: t("assists") },
        ]}
        selected={sort}
        onSelect={setSort}
      />
      {players.length == 0 && (
        <Text style={styles.empty}>{t("noPlayerEvent")}</Text>
      )}
      {players.slice(0, showAll ? undefined : SHORT_COUNT).map((player) => {
        const { teamId, number, rank } = player;
        const id = `${teamId}-${number}`;
        const isOpen = openId == id;
        const team = getTeamById(teamId);
        return (
          <View key={id}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              style={styles.player}
              onPress={() => setOpenId(isOpen ? undefined : id)}
            >
              <Text style={styles.rank}>{rank}</Text>
              <Text style={styles.number}>#{number}</Text>
              {team && <TeamName team={team} hideStar />}
              <Text style={styles.value}>{player[sort]}</Text>
            </Pressable>
            {isOpen && (
              <PlayerDetails
                ranking={ranking}
                getTeam={getTeam}
                teamId={teamId}
                player={player}
              />
            )}
          </View>
        );
      })}
      {players.length > SHORT_COUNT && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showAll }}
          style={styles.more}
          onPress={() => setShowAll(!showAll)}
        >
          <Text style={styles.moreText}>
            {showAll ? `${t("showLess")}  ▴` : `${t("showAll")}  ▾`}
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  player: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    flexDirection: "row",
    gap: 8,
    minHeight: 52,
    paddingVertical: 4,
  },
  rank: { fontWeight: "bold", textAlign: "center", width: 28 },
  number: { fontSize: 16, textDecorationLine: "underline", width: 40 },
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
  value: { fontSize: 18, fontWeight: "bold", minWidth: 32, textAlign: "right" },
  more: { alignItems: "center", justifyContent: "center", minHeight: 44 },
  moreText: { fontWeight: "bold" },
});

export default Scorers;
