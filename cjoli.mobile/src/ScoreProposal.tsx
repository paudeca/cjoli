import dayjs from "dayjs";
import { StyleSheet, Text, View } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { hasDispute } from "./matches";
import type { TeamInfo } from "./ranking";
import type { getResult, Side } from "./scoring";

interface ScoreProposalProps {
  match: Match;
  teams: Record<Side, TeamInfo>;
  isRunning: boolean;
  onSave: (result: ReturnType<typeof getResult>) => void;
}

// for the admins: the scores given by the teams with their link
const ScoreProposal = ({
  match,
  teams,
  isRunning,
  onSave,
}: ScoreProposalProps) => {
  const entries = match.scoreEntries ?? [];
  if (match.done || entries.length == 0) return null;
  const isDispute = hasDispute(match);
  return (
    <View style={[styles.block, isDispute && styles.dispute]}>
      {isDispute && <Text style={styles.alert}>⚠️ {t("differentScores")}</Text>}
      {entries.map(({ source, scoreA, scoreB }) => {
        const { name } = teams[source == "TeamA" ? "A" : "B"];
        const score = `${scoreA} - ${scoreB}`;
        return (
          <View key={source} style={styles.entry}>
            <Text>
              {t("scoreGivenBy", { team: name })}{" "}
              <Text style={styles.score}>{score}</Text>
            </Text>
            <MainButton
              label={t("rightScore")}
              accessibilityLabel={`${t("rightScore")} : ${score}`}
              isDisabled={isRunning}
              onPress={() =>
                onSave({ scoreA, scoreB, forfeitA: false, forfeitB: false })
              }
            />
          </View>
        );
      })}
      {!!match.scoreValidationTime && (
        <Text>
          {t("finalAt", {
            time: dayjs(match.scoreValidationTime).format("LT"),
          })}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  block: {
    backgroundColor: "#f3f4f6",
    borderColor: "#9ca3af",
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    padding: 12,
  },
  dispute: { backgroundColor: "#fef2f2", borderColor: "#b91c1c" },
  alert: { color: "#b91c1c", fontWeight: "bold" },
  entry: { gap: 8 },
  score: { fontSize: 18, fontWeight: "bold" },
});

export default ScoreProposal;
