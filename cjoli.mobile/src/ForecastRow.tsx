import dayjs from "dayjs";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import type { Forecast } from "../../cjoli.client/src/models/Forecast";
import MainButton from "./MainButton";
import type { TeamInfo } from "./ranking";
import ScoreStepper from "./ScoreStepper";
import TeamName from "./TeamName";

interface ForecastRowProps {
  match: Match;
  squadName?: string;
  teamA: TeamInfo;
  teamB: TeamInfo;
  saved?: Forecast;
  // true when it is done
  onSave: (forecast: Forecast) => Promise<boolean>;
  onRemove: (matchId: number) => Promise<boolean>;
}

const ForecastRow = ({
  match,
  squadName,
  teamA,
  teamB,
  saved,
  onSave,
  onRemove,
}: ForecastRowProps) => {
  const [scoreA, setScoreA] = useState(saved?.scoreA ?? 0);
  const [scoreB, setScoreB] = useState(saved?.scoreB ?? 0);
  const [isRunning, setIsRunning] = useState(false);
  const isSaved = saved?.scoreA == scoreA && saved?.scoreB == scoreB;
  const needsWinner = match.shot && scoreA == scoreB;

  const save = async () => {
    setIsRunning(true);
    await onSave({ matchId: match.id, scoreA, scoreB });
    setIsRunning(false);
  };

  const remove = async () => {
    setIsRunning(true);
    if (await onRemove(match.id)) {
      setScoreA(0);
      setScoreB(0);
    }
    setIsRunning(false);
  };

  return (
    <View style={styles.row}>
      <Text style={styles.info}>
        <Text style={styles.time}>{dayjs(match.time).format("LT")}</Text>
        {[squadName, match.location]
          .filter(Boolean)
          .map((label) => ` · ${label}`)
          .join("")}
      </Text>
      <View style={styles.line}>
        <TeamName team={teamA} />
        <ScoreStepper name={teamA.name} value={scoreA} onChange={setScoreA} />
      </View>
      <View style={styles.line}>
        <TeamName team={teamB} />
        <ScoreStepper name={teamB.name} value={scoreB} onChange={setScoreB} />
      </View>
      {needsWinner && (
        <Text style={styles.info}>
          Pas de match nul ici : le vainqueur des tirs au but a un but de plus
        </Text>
      )}
      <View style={styles.line}>
        <View style={styles.main}>
          {isSaved ? (
            <Text accessibilityLiveRegion="polite" style={styles.saved}>
              ✓ Pronostic enregistré
            </Text>
          ) : (
            <MainButton
              label={saved ? "Modifier mon pronostic" : "Valider"}
              isDisabled={isRunning || needsWinner}
              onPress={save}
            />
          )}
        </View>
        {saved && (
          <MainButton
            label="Effacer"
            accessibilityLabel={`Effacer mon pronostic ${teamA.name} - ${teamB.name}`}
            isOutline
            isDisabled={isRunning}
            onPress={remove}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    borderColor: "#d1d5db",
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
    paddingVertical: 12,
  },
  info: { color: "#4b5563" },
  time: { color: "black", fontSize: 16, fontWeight: "bold" },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
  main: { flex: 1 },
  saved: {
    color: "#15803d",
    fontWeight: "bold",
    lineHeight: 48,
    textAlign: "center",
  },
});

export default ForecastRow;
