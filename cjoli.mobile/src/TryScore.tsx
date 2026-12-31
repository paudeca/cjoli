import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import MainButton from "./MainButton";
import type { GetTeam } from "./ranking";
import ScoreStepper from "./ScoreStepper";
import TeamName from "./TeamName";
import { useSimulation } from "./useSimulation";

interface TryScoreProps {
  uid: string;
  match: Match;
  getTeam: GetTeam;
}

const Form = ({
  uid,
  match,
  getTeam,
  onClose,
}: TryScoreProps & { onClose: () => void }) => {
  const { tries, tryScore } = useSimulation(uid);
  const [scores, setScores] = useState([
    match.estimate?.scoreA ?? 0,
    match.estimate?.scoreB ?? 0,
  ]);
  const [scoreA, scoreB] = scores;
  const isRefused = match.shot && scoreA == scoreB;
  const save = (score?: { scoreA: number; scoreB: number }) => {
    tryScore(match.id, score);
    onClose();
  };
  return (
    <View style={styles.form}>
      {[match.positionIdA, match.positionIdB].map((positionId, i) => {
        const team = getTeam(positionId);
        return (
          <View key={positionId} style={styles.line}>
            <TeamName team={team} hideStar />
            <ScoreStepper
              name={team.name}
              value={scores[i]}
              onChange={(value) =>
                setScores(scores.map((s, j) => (j == i ? value : s)))
              }
            />
          </View>
        );
      })}
      {isRefused && <Text>{t("needsWinner")}</Text>}
      <MainButton
        label={t("tryScore")}
        isDisabled={isRefused}
        onPress={() => save({ scoreA, scoreB })}
      />
      {tries?.[match.id] && (
        <MainButton label={t("robotScore")} isOutline onPress={() => save()} />
      )}
    </View>
  );
};

// "what if": changes a simulated score, only on this phone
const TryScore = (props: TryScoreProps) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.toggle}
        onPress={() => setIsOpen(!isOpen)}
      >
        <Text style={styles.label}>
          {t("whatIf")}
          {isOpen ? "  ▴" : "  ▾"}
        </Text>
      </Pressable>
      {isOpen && <Form {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
};

const styles = StyleSheet.create({
  toggle: { justifyContent: "center", minHeight: 48 },
  label: { fontWeight: "600" },
  form: { gap: 8 },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
});

export default TryScore;
