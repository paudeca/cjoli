import dayjs from "dayjs";
import { useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Match, Ranking } from "../../cjoli.client/src/models";
import { URL } from "./api";
import {
  canPlay,
  formatRank,
  getOpenDays,
  getPlayers,
  getRobotText,
  plural,
  type Player,
} from "./forecasts";
import { usePlayer } from "./player";
import { createGetTeamById } from "./ranking";
import { useTheme } from "./ThemeContext";
import { useForecasts } from "./useForecasts";

const getText = (hasPlayer: boolean, matches: Match[], toFill?: Match[]) => {
  if (matches.length == 0) return "Aucun match à deviner pour l'instant";
  if (!hasPlayer) return "Devinez les scores et gagnez des points";
  if (!toFill) return "Mes pronostics et le classement";
  return toFill.length
    ? `Encore ${plural(toFill.length, "match")} à remplir`
    : "Tous vos pronostics sont faits";
};

const Podium = ({ ranking, mine }: { ranking: Ranking; mine?: Player }) => {
  const getTeamById = createGetTeamById(ranking);
  const all = getPlayers(ranking);
  const players = all.filter((p) => p.userId);
  if (players.length == 0) return null;
  const robotText = mine && getRobotText(all, mine);
  return (
    <View style={styles.body}>
      {mine && (
        <View style={styles.mine}>
          <Text style={styles.bold}>
            Ma place : {mine.rank} / {players.length} ·{" "}
            {plural(mine.score, "point")}
          </Text>
          {robotText && <Text style={styles.info}>🤖 {robotText}</Text>}
        </View>
      )}
      {players.slice(0, 3).map((player) => {
        const logo = getTeamById(player.teamId)?.logos[0];
        return (
          <View key={player.userId} style={styles.line}>
            <Text style={styles.rank}>{formatRank(player.rank)}</Text>
            <Text
              numberOfLines={1}
              style={[styles.name, player == mine && styles.bold]}
            >
              {player.login}
            </Text>
            {logo && (
              <Image
                source={{ uri: logo.startsWith("/") ? URL + logo : logo }}
                style={styles.logo}
                resizeMode="contain"
              />
            )}
            <Text style={styles.points}>{player.score}</Text>
          </View>
        );
      })}
    </View>
  );
};

// more visible than the other cards: the parents must find it
const ForecastLink = ({ ranking }: { ranking: Ranking }) => {
  const { secondary, onSecondary } = useTheme();
  const router = useRouter();
  const player = usePlayer();
  const { data: forecasts } = useForecasts(ranking);
  const players = getPlayers(ranking);
  const isOpen = canPlay(ranking);
  if (!isOpen && !players.some((p) => p.userId)) return null;

  const matches = getOpenDays(ranking).flatMap(([, list]) => list);
  const saved = new Set(forecasts?.map((f) => f.matchId));
  const toFill =
    player && !forecasts ? undefined : matches.filter((m) => !saved.has(m.id));
  const next = toFill?.[0];
  const color = { color: onSecondary };
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.card, { backgroundColor: secondary }]}
      onPress={() =>
        router.push({
          pathname: "/[uid]/forecast",
          params: { uid: ranking.tourney.uid },
        })
      }
    >
      <View style={styles.head}>
        <Text importantForAccessibility="no" style={styles.icon}>
          🎯
        </Text>
        <View style={styles.texts}>
          <Text style={[styles.title, color]}>Pronostics</Text>
          <Text style={color}>
            {isOpen ? getText(!!player, matches, toFill) : "Voir le classement"}
          </Text>
          {next && (
            <Text style={color}>
              Prochain match {dayjs(next.time).fromNow()}
            </Text>
          )}
        </View>
        <Text importantForAccessibility="no" style={[styles.icon, color]}>
          ›
        </Text>
      </View>
      <Podium
        ranking={ranking}
        mine={players.find((p) => p.userId && p.userId == player?.id)}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  // its color is also the border of the body
  card: { borderRadius: 12, padding: 2 },
  head: { alignItems: "center", flexDirection: "row", gap: 12, padding: 12 },
  icon: { fontSize: 28 },
  texts: { flex: 1 },
  title: { fontSize: 18, fontWeight: "bold" },
  body: { backgroundColor: "white", borderRadius: 10, padding: 8 },
  mine: { backgroundColor: "#fef3c7", borderRadius: 8, padding: 8 },
  bold: { fontWeight: "bold" },
  info: { color: "#4b5563" },
  line: { alignItems: "center", flexDirection: "row", gap: 8, minHeight: 36 },
  rank: { fontSize: 16, textAlign: "center", width: 32 },
  name: { flex: 1 },
  logo: { height: 28, width: 28 },
  points: { fontWeight: "bold", minWidth: 36, textAlign: "right" },
});

export default ForecastLink;
