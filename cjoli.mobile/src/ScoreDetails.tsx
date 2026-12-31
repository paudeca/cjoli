import { StyleSheet, Text, View } from "react-native";
import type { Score, Squad, Tourney } from "../../cjoli.client/src/models";
import { formatDecimal, t } from "./i18n";
import { getPlan } from "./plan";
import type { GetTeam } from "./ranking";
import { getChances, getPointRows, getTies } from "./points";

interface ScoreDetailsProps {
  tourney: Tourney;
  // the ones of the table
  squads: Squad[];
  scores: Score[];
  index: number;
  getTeam: GetTeam;
}

const PLACES = {
  ahead: { key: "aheadOf", color: "#15803d" },
  behind: { key: "behindOf", color: "#b91c1c" },
  equal: { key: "tiedWith", color: "#4b5563" },
} as const;

// under a team, when its points are not enough to rank it
export const ScoreTies = ({
  tourney,
  squads,
  scores,
  index,
  getTeam,
}: ScoreDetailsProps) =>
  getTies(tourney, squads, [scores, index]).map(
    ({ positionId, place, reason }) => (
      <Text
        key={positionId}
        style={[styles.tie, { color: PLACES[place].color }]}
      >
        {[t(PLACES[place].key, { team: getTeam(positionId).name }), reason]
          .filter(Boolean)
          .join(" · ")}
      </Text>
    ),
  );

const Row = ({
  label,
  value,
  isBold,
}: {
  label: string;
  value: string | number;
  isBold?: boolean;
}) => (
  <View accessible style={styles.row}>
    <Text style={[styles.label, isBold && styles.bold]}>{label}</Text>
    <Text style={isBold && styles.bold}>{formatDecimal(String(value))}</Text>
  </View>
);

const Plan = ({
  tourney,
  squads,
  scores,
  index,
  getTeam,
}: ScoreDetailsProps) => {
  const plan = getPlan(tourney, squads, [scores, index]);
  if (!plan) return null;
  const { place, enough, limits, canTie } = plan;
  const results =
    enough &&
    [
      enough.wins > 0 && t("wins", { count: enough.wins }),
      enough.draws > 0 && t("draws", { count: enough.draws }),
    ]
      .filter(Boolean)
      .join(" + ");
  const rivals = limits.map(({ positionId, against, points, count }) => {
    const team = getTeam(positionId).name;
    if (!against) return t("rivalLimit", { team, points, count });
    const isDrawFine = points >= tourney.config.neutral;
    return t(isDrawFine ? "rivalNoWin" : "rivalLose", {
      team,
      other: getTeam(against).name,
    });
  });
  return (
    <View style={styles.chances}>
      <Row label={t("bestPlace")} value={t("place", { count: place })} isBold />
      {enough ? (
        <Text>{results ? t("placeEnough", { results }) : t("placeSure")}</Text>
      ) : (
        <>
          <Text>{t("winAll")}</Text>
          {(rivals.length > 0 ? rivals : [t("otherResults")]).map((text) => (
            <Text key={text}>• {text}</Text>
          ))}
        </>
      )}
      {canTie && <Text style={styles.note}>{t("tieRules")}</Text>}
    </View>
  );
};

// how a team got its points, and what it can still get
const ScoreDetails = ({
  tourney,
  squads,
  scores,
  index,
  getTeam,
}: ScoreDetailsProps) => {
  const score = scores[index];
  const chances = getChances(tourney, squads, [scores, index]);
  return (
    <View style={styles.box}>
      {getPointRows(tourney, squads, score).map((row) => (
        <Row key={row.label} {...row} label={formatDecimal(row.label)} />
      ))}
      <Row label={t("points")} value={score.total} isBold />
      {chances && (
        <View style={styles.chances}>
          <Row label={t("remainingMatches")} value={chances.remaining} />
          {chances.max !== undefined && (
            <Row label={t("maxPoints")} value={chances.max} />
          )}
          {chances.gaps.map(({ positionId, isAhead, points }) => (
            <Row
              key={positionId}
              label={t(isAhead ? "leadOver" : "gapTo", {
                team: getTeam(positionId).name,
              })}
              value={points || t("samePoints")}
            />
          ))}
        </View>
      )}
      {chances && <Plan {...{ tourney, squads, scores, index, getTeam }} />}
    </View>
  );
};

const styles = StyleSheet.create({
  tie: { fontSize: 13, paddingBottom: 6, paddingLeft: 28 },
  box: {
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  row: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  label: { flex: 1 },
  note: { color: "#4b5563", fontSize: 12, paddingVertical: 4 },
  bold: { fontWeight: "bold" },
  chances: {
    borderColor: "#9ca3af",
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
    paddingTop: 4,
  },
});

export default ScoreDetails;
