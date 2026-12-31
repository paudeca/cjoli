import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { TeamPlayer } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { StatsRow } from "./PlayerDetails";
import { getNumber, type getUnknownNumbers } from "./roster";

interface UnknownNumberProps {
  unknown: ReturnType<typeof getUnknownNumbers>[number];
  present: TeamPlayer[];
  isRunning: boolean;
  onAdd: () => void;
  onSave: (player: TeamPlayer) => void;
}

// who is this number of the match sheets?
const UnknownNumber = ({
  unknown: { stats, absent },
  present,
  isRunning,
  onAdd,
  onSave,
}: UnknownNumberProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const { number } = stats;
  return (
    <View style={styles.box}>
      <StatsRow label={`#${number}`} stats={stats} />
      {absent ? (
        <MainButton
          label={t("wasPresent", { name: absent.name })}
          isDisabled={isRunning}
          onPress={() => onSave({ ...absent, isAbsent: false })}
        />
      ) : (
        <MainButton
          label={t("addNumber", { number })}
          isDisabled={isRunning}
          onPress={onAdd}
        />
      )}
      {present.length > 0 && (
        <MainButton
          label={t("tookNumber", { number })}
          isOutline
          isDisabled={isRunning}
          onPress={() => setIsOpen(!isOpen)}
        />
      )}
      {isOpen &&
        present.map((player) => (
          <Pressable
            key={player.id}
            accessibilityRole="button"
            disabled={isRunning}
            style={styles.player}
            onPress={() => onSave({ ...player, tourneyNumber: number })}
          >
            <Text>
              #{getNumber(player)} {player.name}
            </Text>
          </Pressable>
        ))}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { gap: 8 },
  player: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    justifyContent: "center",
    minHeight: 48,
  },
});

export default UnknownNumber;
