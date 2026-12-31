import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from "react-native";
import type { MatchEvent, Tourney } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { EVENT_ICONS, getLabels, getPlayerName } from "./matchSheet";
import type { TeamInfo } from "./ranking";
import { isValidMinute, toClock, toNumber, type EventDraft } from "./scoring";
import TeamName from "./TeamName";

export const Field = ({
  label,
  help,
  value,
  keyboardType,
  autoFocus,
  maxLength,
  isWide,
  onChange,
}: {
  label: string;
  help?: string;
  value: string;
  keyboardType?: KeyboardTypeOptions;
  autoFocus?: boolean;
  maxLength?: number;
  // for a date
  isWide?: boolean;
  onChange: (value: string) => void;
}) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.line}>
      <TextInput
        accessibilityLabel={label}
        style={[
          styles.input,
          keyboardType ? styles.short : styles.long,
          isWide && styles.wide,
        ]}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        selectTextOnFocus
        autoFocus={autoFocus}
        maxLength={maxLength}
      />
      {!!help && (
        <Text accessibilityLiveRegion="polite" style={styles.help}>
          {help}
        </Text>
      )}
    </View>
  </View>
);

interface EventFormProps {
  tourney: Tourney;
  event: EventDraft;
  // none for a note
  team?: TeamInfo;
  isRunning: boolean;
  onSave: (event: Omit<MatchEvent, "id"> & { id?: number }) => void;
  onCancel: () => void;
}

const toText = (value?: number | null) => (value == null ? "" : `${value}`);

// a line of the sheet: a goal, a penalty or a note
const EventForm = ({
  tourney,
  event,
  team,
  isRunning,
  onSave,
  onCancel,
}: EventFormProps) => {
  const { type } = event;
  const { matchDuration } = tourney;
  const [minute, setMinute] = useState(
    `${toClock(event.minute ?? 0, matchDuration)}`,
  );
  const [numbers, setNumbers] = useState({
    player: toText(event.player),
    assist1: toText(event.assist1),
    assist2: toText(event.assist2),
  });
  const [text, setText] = useState(event.text ?? "");

  const renderPlayer = (id: keyof typeof numbers, label: string) => {
    const number = toNumber(numbers[id]);
    return (
      <Field
        label={label}
        // the name confirms the number
        help={
          number === undefined
            ? undefined
            : getPlayerName(tourney, team?.id, number)
        }
        value={numbers[id]}
        keyboardType="number-pad"
        onChange={(value) => setNumbers({ ...numbers, [id]: value })}
      />
    );
  };

  const isValid =
    isValidMinute(minute, matchDuration) && (type != "Note" || !!text.trim());
  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>
        {EVENT_ICONS[type]} {getLabels()[type]}
      </Text>
      {team && (
        <View style={styles.line}>
          <TeamName team={team} hideStar />
        </View>
      )}
      <Field
        label={matchDuration ? t("remaining") : t("minute")}
        value={minute}
        keyboardType="numeric"
        autoFocus
        onChange={setMinute}
      />
      {type == "Goal" && (
        <>
          {renderPlayer("player", t("scorer"))}
          {renderPlayer("assist1", t("assist1"))}
          {renderPlayer("assist2", t("assist2"))}
        </>
      )}
      {type == "Penalty" && renderPlayer("player", t("playerNumber"))}
      {type != "Goal" && (
        <Field
          label={type == "Note" ? t("note") : t("reason")}
          value={text}
          onChange={setText}
        />
      )}
      <MainButton
        label={isRunning ? t("wait") : t("save")}
        isDisabled={isRunning || !isValid}
        onPress={() =>
          onSave({
            ...event,
            minute: toClock(Number(minute), matchDuration),
            player: toNumber(numbers.player),
            assist1: toNumber(numbers.assist1),
            assist2: toNumber(numbers.assist2),
            text: text.trim() || undefined,
          })
        }
      />
      <MainButton label={t("cancel")} isOutline onPress={onCancel} />
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: 12, paddingVertical: 8 },
  title: { fontSize: 18, fontWeight: "bold" },
  line: { alignItems: "center", flexDirection: "row", gap: 12 },
  field: { gap: 4 },
  label: { fontWeight: "600" },
  input: {
    borderColor: "#9ca3af",
    borderRadius: 8,
    borderWidth: 1,
    color: "black",
    fontSize: 18,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  short: { width: 88 },
  wide: { width: 136 },
  long: { flex: 1 },
  help: { flex: 1, fontSize: 16 },
});

export default EventForm;
