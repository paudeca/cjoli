import dayjs from "dayjs";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Match } from "../../cjoli.client/src/models";
import type { Forecast } from "../../cjoli.client/src/models/Forecast";
import MainButton from "./MainButton";
import type { TeamInfo } from "./ranking";
import TeamName from "./TeamName";

const MAX = 100;

const Stepper = ({
  name,
  value,
  onChange,
}: {
  name: string;
  value: number;
  onChange: (value: number) => void;
}) => (
  <View style={styles.stepper}>
    {[-1, 1].map((step) => {
      const isDisabled = value + step < 0 || value + step > MAX;
      const button = (
        <Pressable
          key={step}
          accessibilityRole="button"
          accessibilityLabel={`${step > 0 ? "+1" : "-1"} ${name}`}
          disabled={isDisabled}
          style={[styles.step, isDisabled && styles.disabled]}
          onPress={() => onChange(value + step)}
        >
          <Text style={styles.sign}>{step > 0 ? "+" : "−"}</Text>
        </Pressable>
      );
      return step < 0 ? (
        button
      ) : (
        <View key={step} style={styles.stepper}>
          <Text accessibilityLabel={`${name} : ${value}`} style={styles.value}>
            {value}
          </Text>
          {button}
        </View>
      );
    })}
  </View>
);

interface ForecastRowProps {
  match: Match;
  squadName?: string;
  teamA: TeamInfo;
  teamB: TeamInfo;
  saved?: Forecast;
  onSave: (forecast: Forecast) => Promise<void>;
}

const ForecastRow = ({
  match,
  squadName,
  teamA,
  teamB,
  saved,
  onSave,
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
        <Stepper name={teamA.name} value={scoreA} onChange={setScoreA} />
      </View>
      <View style={styles.line}>
        <TeamName team={teamB} />
        <Stepper name={teamB.name} value={scoreB} onChange={setScoreB} />
      </View>
      {needsWinner && (
        <Text style={styles.info}>
          Pas de match nul ici : le vainqueur des tirs au but a un but de plus
        </Text>
      )}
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
  stepper: { alignItems: "center", flexDirection: "row" },
  step: {
    alignItems: "center",
    backgroundColor: "#e5e7eb",
    borderRadius: 24,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  disabled: { opacity: 0.4 },
  sign: { fontSize: 24, fontWeight: "bold" },
  value: { fontSize: 24, fontWeight: "bold", textAlign: "center", width: 48 },
  saved: {
    color: "#15803d",
    fontWeight: "bold",
    lineHeight: 48,
    textAlign: "center",
  },
});

export default ForecastRow;
