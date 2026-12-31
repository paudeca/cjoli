import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import { createGetTeamById } from "./ranking";
import TeamName from "./TeamName";

interface TeamPickerProps {
  ranking: Ranking;
  teamId?: number;
  // else the team of the player
  text?: string;
  // not in the list
  hiddenId?: number;
  onSelect: (teamId: number) => void;
}

// the chosen team, which opens the list of the others
const TeamPicker = ({
  ranking,
  teamId,
  text,
  hiddenId,
  onSelect,
}: TeamPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const getTeamById = createGetTeamById(ranking);
  const team = getTeamById(teamId);
  return (
    <View style={styles.box}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          text
            ? [text, team?.name].filter(Boolean).join(" : ")
            : team
              ? t("yourTeamIs", { team: team.name })
              : t("chooseTeam")
        }
        accessibilityState={{ expanded: isOpen }}
        style={styles.line}
        onPress={() => setIsOpen(!isOpen)}
      >
        {team ? (
          <TeamName team={team} />
        ) : (
          <Text style={styles.empty}>{text ?? t("chooseTeam")}</Text>
        )}
        <Text>{isOpen ? "▴" : "▾"}</Text>
      </Pressable>
      {isOpen &&
        ranking.tourney.teams
          .filter(({ id }) => id != hiddenId)
          .map(({ id }) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              style={[styles.line, styles.choice]}
              onPress={() => {
                setIsOpen(false);
                onSelect(id);
              }}
            >
              <TeamName team={getTeamById(id)!} />
            </Pressable>
          ))}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { borderColor: "#9ca3af", borderRadius: 8, borderWidth: 1 },
  line: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  choice: {
    borderColor: "#d1d5db",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  empty: { color: "#4b5563", flex: 1 },
});

export default TeamPicker;
