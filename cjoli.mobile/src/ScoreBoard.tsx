import dayjs from "dayjs";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import { URL } from "./api";
import { getDayFormat, t } from "./i18n";
import { getDisplayScore, isLiveMatch } from "./matches";
import { getResult, type TeamInfo } from "./ranking";
import Star from "./Star";
import { useTheme } from "./ThemeContext";

interface BoardTeamProps {
  team: TeamInfo;
  isForfeit?: boolean;
  penalty?: number;
}

const BoardTeam = ({ team, isForfeit, penalty }: BoardTeamProps) => {
  const router = useRouter();
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const teamId = team.id;
  return (
    <Pressable
      // a position without a known team has no page
      disabled={!teamId}
      accessibilityRole={teamId ? "button" : undefined}
      accessibilityLabel={
        teamId ? t("teamPageOf", { team: team.name }) : undefined
      }
      style={styles.team}
      onPress={() =>
        teamId &&
        router.push({
          pathname: "/[uid]/team/[teamId]",
          params: { uid, teamId },
        })
      }
    >
      <View style={styles.logos}>
        {team.logos.map((logo, i) => (
          <Image
            key={i}
            source={{ uri: logo.startsWith("/") ? URL + logo : logo }}
            // the second one is the color or the flag of the team
            style={i == 0 ? styles.logo : styles.suffix}
            resizeMode="contain"
          />
        ))}
      </View>
      <Text style={styles.name}>
        {team.isMine && <Star />}
        {team.name}
      </Text>
      {isForfeit && <Text style={styles.forfeit}>{t("forfeit")}</Text>}
      {!!penalty && <Text style={styles.penalty}>{penalty}P</Text>}
    </Pressable>
  );
};

interface ScoreBoardProps {
  match: Match;
  squadName?: string;
  teamA: TeamInfo;
  teamB: TeamInfo;
}

const ScoreBoard = ({ match, squadName, teamA, teamB }: ScoreBoardProps) => {
  const { card } = useTheme();
  const time = dayjs(match.time);
  const isLive = isLiveMatch(match);
  const { scoreA, scoreB } = getDisplayScore(match);
  const getColor = (isA: boolean) =>
    match.done && getResult(match, isA) == "win" ? "#15803d" : "black";
  const details = [
    time.format(`dddd ${getDayFormat()} LT`),
    squadName,
    match.location,
  ];
  return (
    <View style={[styles.card, card]}>
      {isLive && <Text style={styles.live}>{t("live")}</Text>}
      {match.done && <Text style={styles.final}>{t("finalScore")}</Text>}
      <Text style={styles.details}>{details.filter(Boolean).join(" · ")}</Text>
      <View style={styles.board}>
        <BoardTeam
          team={teamA}
          isForfeit={match.forfeitA}
          penalty={match.penaltyA}
        />
        {match.done || isLive ? (
          <Text
            accessibilityLabel={t("scoreSpoken", { a: scoreA, b: scoreB })}
            style={styles.score}
          >
            <Text style={{ color: getColor(true) }}>{scoreA}</Text>
            <Text style={styles.dash}> – </Text>
            <Text style={{ color: getColor(false) }}>{scoreB}</Text>
          </Text>
        ) : (
          <View accessible style={styles.before}>
            <Text style={styles.time}>{time.format("LT")}</Text>
            <Text style={styles.details}>{time.fromNow()}</Text>
          </View>
        )}
        <BoardTeam
          team={teamB}
          isForfeit={match.forfeitB}
          penalty={match.penaltyB}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    gap: 4,
    padding: 12,
  },
  live: {
    backgroundColor: "#b91c1c",
    borderRadius: 8,
    color: "white",
    fontWeight: "bold",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  final: { fontWeight: "bold" },
  details: { color: "#4b5563", textAlign: "center" },
  board: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 4,
    marginTop: 8,
  },
  team: { alignItems: "center", flex: 1, gap: 8, minHeight: 48 },
  logos: { alignItems: "flex-end", flexDirection: "row", minHeight: 64 },
  logo: { height: 64, width: 64 },
  suffix: { height: 24, width: 24 },
  name: { fontSize: 16, fontWeight: "600", textAlign: "center" },
  score: { fontSize: 44, fontWeight: "bold", marginTop: 4 },
  dash: { color: "#6b7280", fontSize: 28 },
  before: { alignItems: "center", marginTop: 4 },
  time: { fontSize: 32, fontWeight: "bold" },
  forfeit: { color: "#b91c1c", fontWeight: "bold" },
  penalty: { color: "#92400e", fontWeight: "bold" },
});

export default ScoreBoard;
