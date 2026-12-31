import dayjs from "dayjs";
import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import type { Match, Tourney } from "../../cjoli.client/src/models";
import { formatTime, getLocations, getNextMatches, parseTime } from "./delay";
import { Field } from "./EventForm";
import { t } from "./i18n";
import MainButton from "./MainButton";
import Tabs from "./Tabs";

const LAST_MINUTE = 24 * 60 - 1;

export interface Move {
  time: string;
  location?: string;
  withNext: boolean;
}

interface MoveMatchProps {
  tourney: Tourney;
  match: Match;
  isRunning: boolean;
  onSave: (move: Move) => void;
  onCancel: () => void;
}

// another time or another rink, also for the next matches after a delay
const MoveMatch = ({
  tourney,
  match,
  isRunning,
  onSave,
  onCancel,
}: MoveMatchProps) => {
  const start = dayjs(match.time);
  const oldMinutes = start.hour() * 60 + start.minute();
  const [time, setTime] = useState(formatTime(oldMinutes));
  const [location, setLocation] = useState(match.location ?? "");
  const [withNext, setWithNext] = useState(true);
  const locations = getLocations(tourney);
  const nextCount = getNextMatches(tourney, match).length;

  const minutes = parseTime(time);
  const delay = (minutes ?? oldMinutes) - oldMinutes;
  const moveNext = withNext && nextCount > 0 && delay != 0;
  const change = (step: number) =>
    setTime(
      formatTime(
        Math.min(LAST_MINUTE, Math.max(0, (minutes ?? oldMinutes) + step)),
      ),
    );
  const label = delay
    ? t(delay > 0 ? "delayMatches" : "advanceMatches", {
        count: moveNext ? nextCount + 1 : 1,
        minutes: Math.abs(delay),
      })
    : t("save");

  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("moveMatch")}
      </Text>
      <Field
        label={t("matchTime")}
        help={start.format("dddd")}
        value={time}
        keyboardType="numeric"
        maxLength={5}
        onChange={setTime}
      />
      <View style={styles.line}>
        {[-5, 5].map((step) => (
          <View key={step} style={styles.button}>
            <MainButton
              label={`${step > 0 ? "+" : "−"}5 min`}
              isOutline
              onPress={() => change(step)}
            />
          </View>
        ))}
      </View>
      {locations.length > 1 && (
        <View style={styles.group}>
          <Text style={styles.label}>{t("rink")}</Text>
          <Tabs
            tabs={locations.map((id) => ({ id, label: id }))}
            selected={location}
            onSelect={setLocation}
          />
        </View>
      )}
      {nextCount > 0 && (
        <View style={styles.line}>
          <View style={styles.button}>
            <Text style={styles.label}>{t("moveNext")}</Text>
            <Text style={styles.help}>
              {[
                t("matchCount", { count: nextCount }),
                match.location,
                start.format("dddd"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
          <Switch
            accessibilityLabel={t("moveNext")}
            value={withNext}
            onValueChange={setWithNext}
            trackColor={{ true: "#15803d" }}
          />
        </View>
      )}
      <MainButton
        label={isRunning ? t("wait") : label}
        isDisabled={
          isRunning ||
          minutes === undefined ||
          (delay == 0 && location == (match.location ?? ""))
        }
        onPress={() =>
          onSave({
            time: `${start.format("YYYY-MM-DD")}T${formatTime(minutes!)}:00`,
            location: location || undefined,
            withNext: moveNext,
          })
        }
      />
      <MainButton label={t("cancel")} isOutline onPress={onCancel} />
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  group: { gap: 4 },
  label: { fontWeight: "600" },
  help: { color: "#4b5563" },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
  button: { flex: 1 },
});

export default MoveMatch;
