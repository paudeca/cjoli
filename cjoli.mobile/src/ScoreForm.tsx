import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Match, TourneyConfig } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { getDisplayScore, isLiveMatch } from "./matches";
import type { TeamInfo } from "./ranking";
import ScoreStepper from "./ScoreStepper";
import {
  getResult,
  needsWinner,
  SIDES,
  type ScoreEntry,
  type Side,
} from "./scoring";
import TeamName from "./TeamName";
import type { Penalties } from "./useScoring";

interface ScoreFormProps {
  match: Match;
  config?: TourneyConfig;
  teams: Record<Side, TeamInfo>;
  isRunning: boolean;
  onSave: (result: ReturnType<typeof getResult>, penalties?: Penalties) => void;
  onCancel: () => void;
}

// the final score, which starts from the goals of the sheet, else from the score
// given by a team
const ScoreForm = ({
  match,
  config,
  teams,
  isRunning,
  onSave,
  onCancel,
}: ScoreFormProps) => {
  const [entry, setEntry] = useState<ScoreEntry>(() => {
    const { scoreA, scoreB } =
      (!isLiveMatch(match) && match.scoreEntries?.[0]) ||
      getDisplayScore(match);
    return { scores: { A: scoreA, B: scoreB } };
  });
  const [penalties, setPenalties] = useState({
    A: match.penaltyA ?? 0,
    B: match.penaltyB ?? 0,
  });
  const { scores, forfeit, winner } = entry;
  const hasShootout = needsWinner(match, entry);

  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("finalScore")}
      </Text>
      {SIDES.map((side) => {
        const { name } = teams[side];
        return (
          <View key={side} style={styles.team}>
            <View style={styles.line}>
              <TeamName team={teams[side]} hideStar />
              {!forfeit && (
                <ScoreStepper
                  name={name}
                  value={scores[side]}
                  onChange={(value) =>
                    setEntry({ ...entry, scores: { ...scores, [side]: value } })
                  }
                />
              )}
            </View>
            {config?.hasPenalty && (
              <View style={styles.line}>
                <Text style={styles.label}>{t("statPenalty")}</Text>
                <ScoreStepper
                  name={t("penaltiesOf", { team: name })}
                  value={penalties[side]}
                  onChange={(value) =>
                    setPenalties({ ...penalties, [side]: value })
                  }
                />
              </View>
            )}
            {config?.hasForfeit && (
              <MainButton
                label={
                  forfeit == side
                    ? `✓ ${t("forfeit")}`
                    : t("forfeitOf", { team: name })
                }
                isOutline={forfeit != side}
                onPress={() =>
                  setEntry({
                    ...entry,
                    forfeit: forfeit == side ? undefined : side,
                  })
                }
              />
            )}
          </View>
        );
      })}
      {hasShootout && (
        <View style={styles.team}>
          <Text style={styles.bold}>{t("whoWinsShootout")}</Text>
          {SIDES.map((side) => (
            <MainButton
              key={side}
              label={`${winner == side ? "✓ " : ""}${teams[side].name}`}
              isOutline={winner != side}
              onPress={() => setEntry({ ...entry, winner: side })}
            />
          ))}
          <Text style={styles.help}>{t("shootoutHelp")}</Text>
        </View>
      )}
      <MainButton
        label={isRunning ? t("wait") : t("saveFinalScore")}
        isDisabled={isRunning || (hasShootout && !winner)}
        onPress={() =>
          onSave(
            getResult(match, entry),
            config?.hasPenalty
              ? { penaltyA: penalties.A, penaltyB: penalties.B }
              : undefined,
          )
        }
      />
      <MainButton label={t("cancel")} isOutline onPress={onCancel} />
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  team: { gap: 8 },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
  label: { flex: 1 },
  bold: { fontWeight: "bold" },
  help: { color: "#4b5563" },
});

export default ScoreForm;
