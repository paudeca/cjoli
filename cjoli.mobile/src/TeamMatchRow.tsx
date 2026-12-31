import dayjs from "dayjs";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import { getDisplayScore, isLiveMatch } from "./matches";
import { getResult, isShootout, type GetTeam } from "./ranking";
import { RESULT_COLORS } from "./ScoreBadge";
import TeamName from "./TeamName";

const getResults = () => ({
  win: { label: t("winShort"), name: t("win") },
  draw: { label: t("drawShort"), name: t("draw") },
  loss: { label: t("lossShort"), name: t("loss") },
});

interface TeamMatchRowProps {
  match: Match;
  teamId: number;
  squadName?: string;
  getTeam: GetTeam;
}

// a match seen by the team: its score is always on the left
const TeamMatchRow = ({
  match,
  teamId,
  squadName,
  getTeam,
}: TeamMatchRowProps) => {
  const router = useRouter();
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const isA = getTeam(match.positionIdA).id == teamId;
  const isLive = isLiveMatch(match);
  const hasScore = match.done || isLive;
  const { scoreA, scoreB } = getDisplayScore(match);
  const time = dayjs(match.time).format("LT");
  const result = getResult(match, isA);
  const isForfeit = match.forfeitA || match.forfeitB;
  const details = [
    hasScore && time,
    match.isEvent ? t("friendly") : squadName,
    match.location,
    match.done && isForfeit && t("forfeit"),
    match.done && !isForfeit && isShootout(match) && t("afterShootout"),
  ];
  return (
    <Pressable
      // a friendly match has no sheet
      disabled={match.isEvent}
      accessibilityRole={match.isEvent ? undefined : "button"}
      accessibilityHint={match.isEvent ? undefined : t("openSheet")}
      style={styles.row}
      onPress={() =>
        router.push({
          pathname: "/[uid]/match/[matchId]",
          params: { uid, matchId: match.id },
        })
      }
    >
      {match.done ? (
        <Text
          accessibilityLabel={getResults()[result].name}
          style={[styles.result, RESULT_COLORS[result]]}
        >
          {getResults()[result].label}
        </Text>
      ) : (
        <View style={{ width: 32 }} />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: "row" }}>
          <TeamName
            team={getTeam(isA ? match.positionIdB : match.positionIdA)}
          />
        </View>
        <Text style={styles.details}>
          {details.filter(Boolean).join(" · ")}
        </Text>
      </View>
      {isLive && <Text style={styles.live}>{t("live")}</Text>}
      <Text style={styles.score}>
        {hasScore
          ? isA
            ? `${scoreA} – ${scoreB}`
            : `${scoreB} – ${scoreA}`
          : time}
      </Text>
      {!match.isEvent && (
        <Text importantForAccessibility="no" style={styles.arrow}>
          ›
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    borderColor: "#9ca3af",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 8,
    minHeight: 56,
    paddingVertical: 6,
  },
  result: {
    borderRadius: 8,
    fontWeight: "bold",
    overflow: "hidden",
    paddingVertical: 6,
    textAlign: "center",
    width: 32,
  },
  details: { color: "#4b5563" },
  live: { color: "#b91c1c", fontWeight: "bold" },
  score: { fontSize: 18, fontWeight: "bold" },
  arrow: { color: "#4b5563", fontSize: 22, lineHeight: 24 },
});

export default TeamMatchRow;
