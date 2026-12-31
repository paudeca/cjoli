import dayjs from "dayjs";
import { useRouter } from "expo-router";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import type { Match, Squad, Tourney } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import { getBlocks, type GetTeam } from "./ranking";
import ScoreBadge from "./ScoreBadge";
import SimulatedScore, { useIsSimulated } from "./SimulatedScore";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";

const GRAY = "#9ca3af";

interface BracketMatchProps {
  uid: string;
  match: Match;
  getTeam: GetTeam;
  isTitle?: boolean;
  isPath: boolean;
}

const BracketMatch = ({
  uid,
  match,
  getTeam,
  isTitle,
  isPath,
}: BracketMatchProps) => {
  const router = useRouter();
  const { star } = useTheme();
  const isSimulated = useIsSimulated(uid, match);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t("openSheet")}
      style={[
        styles.match,
        isTitle && styles.title,
        isPath && { borderColor: star, borderWidth: 2, padding: 5 },
      ]}
      onPress={() =>
        router.push({
          pathname: "/[uid]/match/[matchId]",
          params: { uid, matchId: match.id },
        })
      }
    >
      <View style={styles.head}>
        <Text style={[styles.info, isTitle && styles.strong]}>
          {isTitle ? "🏆 Finale" : match.name}
        </Text>
        {!match.done && (
          <Text style={styles.info}>{dayjs(match.time).format("ddd LT")}</Text>
        )}
      </View>
      {[true, false].map((isA) => (
        <View key={String(isA)} style={styles.team}>
          <TeamName
            team={getTeam(isA ? match.positionIdA : match.positionIdB)}
            hideStar
            isSmall
          />
          {match.done && <ScoreBadge match={match} isA={isA} />}
          {isSimulated && <SimulatedScore match={match} isA={isA} />}
        </View>
      ))}
    </Pressable>
  );
};

interface BracketProps {
  tourney: Tourney;
  squad: Squad;
  getTeam: GetTeam;
}

// from top to bottom, the whole bracket on the screen: the semis side by side,
// then the final. The path of my team stands out
const Bracket = ({ tourney, squad, getTeam }: BracketProps) => {
  const { card, star } = useTheme();
  const title = tourney.ranks.find((rank) => rank.order == 1);
  const isPath = (match?: Match) =>
    !!match &&
    [match.positionIdA, match.positionIdB].some((id) => getTeam(id).isMine);

  const renderMatch = (match: Match, isTitle?: boolean) => (
    <BracketMatch
      key={match.id}
      uid={tourney.uid}
      match={match}
      getTeam={getTeam}
      isTitle={isTitle}
      isPath={isPath(match)}
    />
  );
  const renderLine = (key: string, isMine: boolean, style: ViewStyle) => (
    <View
      key={key}
      style={[styles.line, { borderColor: isMine ? star : GRAY }, style]}
    />
  );

  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.squad}>
        {squad.name}
      </Text>
      {getBlocks(squad.matches).map(({ sides, finals: [final, other] }, i) => (
        <View key={i} style={i > 0 && styles.next}>
          <View style={styles.sides}>
            {sides.map(({ quarters, semi }, side) => (
              <View key={side} style={styles.side}>
                {quarters.map((match) => renderMatch(match))}
                {semi && quarters.length > 0 && (
                  <View style={styles.link}>
                    {renderLine("semi", isPath(semi), styles.down)}
                  </View>
                )}
                {semi && renderMatch(semi)}
              </View>
            ))}
          </View>
          {final && sides.length == 2 && (
            <View style={styles.join}>
              {sides
                .map(({ semi }, side) => ({
                  side,
                  isMine: isPath(semi) && isPath(final),
                }))
                // the path last, above the other line
                .sort((a, b) => Number(a.isMine) - Number(b.isMine))
                .flatMap(({ side, isMine }) => [
                  renderLine(
                    `side${side}`,
                    isMine,
                    side ? styles.right : styles.left,
                  ),
                  renderLine(`down${side}`, isMine, styles.toFinal),
                ])}
            </View>
          )}
          {final &&
            renderMatch(
              final,
              i == 0 && title?.squadId == squad.id && title.value == 1,
            )}
          {other && <View style={styles.other}>{renderMatch(other)}</View>}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 8 },
  squad: { fontSize: 18, fontWeight: "bold", paddingHorizontal: 4 },
  next: { marginTop: 24 },
  sides: { flexDirection: "row", gap: 8 },
  side: { flex: 1, gap: 8, justifyContent: "flex-end" },
  match: {
    backgroundColor: "white",
    borderColor: "#d1d5db",
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
  },
  title: { backgroundColor: "#fffbeb" },
  head: {
    columnGap: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  info: { color: "#4b5563", fontSize: 12 },
  strong: { color: "black", fontWeight: "bold" },
  team: { alignItems: "center", flexDirection: "row", gap: 4, minHeight: 40 },
  other: { marginHorizontal: 24, marginTop: 16 },
  line: { position: "absolute" },
  link: { height: 24, marginVertical: -8 },
  down: { borderLeftWidth: 2, bottom: 0, left: "50%", top: 0 },
  join: { height: 24 },
  left: {
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    height: 12,
    left: "25%",
    right: "50%",
    top: 0,
  },
  right: {
    borderBottomWidth: 2,
    borderRightWidth: 2,
    height: 12,
    left: "50%",
    right: "25%",
    top: 0,
  },
  toFinal: {
    borderLeftWidth: 2,
    bottom: 0,
    left: "50%",
    marginLeft: -1,
    top: 10,
  },
});

export default Bracket;
